param([int]$Port = 8768)

Add-Type -AssemblyName System.Web
$root = $PSScriptRoot
if ([string]::IsNullOrEmpty($root)) { $root = (Get-Location).Path }

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Host "法鼓山繪本禪行導覽伺服器已啟動：http://127.0.0.1:$Port/" -ForegroundColor Green
Write-Host "支援即時檢索《法鼓全集 2020 紀念版》（https://ddc.shengyen.org/），關閉此視窗即可停止伺服器。"

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".svg"  = "image/svg+xml"
  ".json" = "application/json; charset=utf-8"
}

function Clean-Query([string]$raw) {
  $c = $raw -replace '什麼是|甚麼是|請問|法鼓山的|法鼓山|聖嚴法師在|聖嚴法師|的故事|怎麼辦|怎麼樣|怎麼|如何|為什麼|為何|可以嗎|嗎|呢|的|[？?！!。，,\s、：「」『』（）()]', ' '
  $c = ($c -replace '\s+', ' ').Trim()
  if ([string]::IsNullOrWhiteSpace($c)) { return $raw.Trim() }
  return $c
}

function Query-DDC([string]$term) {
  $enc = [System.Uri]::EscapeDataString($term)
  $searchUrl = "https://ddc.shengyen.org/search.php?q=$enc"
  $resp = Invoke-WebRequest -Uri $searchUrl -UseBasicParsing -TimeoutSec 12
  $html = $resp.Content

  $totalHits = 0
  $mHits = [regex]::Match($html, '有\s*(\d+)\s*篇符合')
  if ($mHits.Success) { $totalHits = [int]$mHits.Groups[1].Value }

  $results = @()
  $listIdx = $html.IndexOf('id="card-result-list"')
  if ($listIdx -gt 0) {
    $sub = $html.Substring($listIdx)
    $cards = [regex]::Matches($sub, '<div class="card">.*?<div class="card-body[^>]*>(.*?)</div>\s*</div>\s*</div>', 'Singleline')
    # Fallback regex matching header + body together cleanly
    $cardChunks = [regex]::Split($sub, '<div class="card">') | Select-Object -Skip 1
    foreach ($chunk in $cardChunks) {
      if ($results.Count -ge 3) { break }
      $linkMatch = [regex]::Match($chunk, '<a[^>]+class="card-link"[^>]+href="([^"]+)"[^>]*>(.*?)</a>', 'Singleline')
      if (-not $linkMatch.Success) { continue }
      $relHref = $linkMatch.Groups[1].Value -replace '^\./', ''
      $linkInner = $linkMatch.Groups[2].Value
      $bookMatch = [regex]::Match($linkInner, '<span class="book-title">(.*?)</span>', 'Singleline')
      $book = if ($bookMatch.Success) { [System.Net.WebUtility]::HtmlDecode(($bookMatch.Groups[1].Value -replace '<[^>]+>', '')).Trim() } else { '法鼓全集' }
      $chapterRaw = $linkInner -replace '<span class="book-title">.*?</span>', ''
      $chapter = [System.Net.WebUtility]::HtmlDecode(($chapterRaw -replace '<[^>]+>', '')).Trim()

      $snippets = @()
      $liMatches = [regex]::Matches($chunk, '<li class="list-item">(.*?)</li>', 'Singleline')
      foreach ($li in $liMatches) {
        if ($snippets.Count -ge 2) { break }
        $txt = $li.Groups[1].Value -replace '<span[^>]+back-reader-btn[^>]*>.*?</span>', ''
        $txt = [System.Net.WebUtility]::HtmlDecode(($txt -replace '<[^>]+>', '' -replace '\s+', ' ')).Trim()
        if ($txt.Length -gt 160) { $txt = $txt.Substring(0, 160) + '⋯' }
        if ($txt) { $snippets += $txt }
      }

      $results += [PSCustomObject]@{
        book     = $book
        chapter  = $chapter
        url      = "https://ddc.shengyen.org/$relHref"
        snippets = $snippets
      }
    }
  }

  return [PSCustomObject]@{
    usedQuery = $term
    totalHits = $totalHits
    searchUrl = $searchUrl
    results   = $results
  }
}

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $ctx.Response.KeepAlive = $false
    $path = $ctx.Request.Url.AbsolutePath

    if ($path -eq "/api/ddc-search") {
      $qs = [System.Web.HttpUtility]::ParseQueryString($ctx.Request.Url.Query, [System.Text.Encoding]::UTF8)
      $rawQ = ($qs["q"] + "").Trim()
      $payload = $null

      if (-not [string]::IsNullOrWhiteSpace($rawQ)) {
        $cleaned = Clean-Query $rawQ
        $candidates = @($cleaned)
        $parts = $cleaned -split '\s+' | Where-Object { $_.Length -ge 2 }
        if ($parts.Count -gt 1) {
          $candidates += ($parts | Sort-Object Length -Descending)
        }
        if ($cleaned.Length -gt 4 -and $parts.Count -eq 1) {
          $candidates += $cleaned.Substring(0, 4)
          $candidates += $cleaned.Substring($cleaned.Length - 4)
        }
        $candidates = $candidates | Select-Object -Unique

        foreach ($cand in $candidates) {
          $res = Query-DDC $cand
          $payload = $res
          if ($res.results.Count -gt 0) { break }
        }
      }

      if ($null -eq $payload) {
        $payload = [PSCustomObject]@{
          usedQuery = $rawQ
          totalHits = 0
          searchUrl = "https://ddc.shengyen.org/"
          results   = @()
        }
      }

      $json = [PSCustomObject]@{
        ok        = $true
        usedQuery = $payload.usedQuery
        totalHits = $payload.totalHits
        searchUrl = $payload.searchUrl
        results   = $payload.results
      } | ConvertTo-Json -Depth 5 -Compress

      $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
      $ctx.Response.ContentType = "application/json; charset=utf-8"
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $ctx.Response.OutputStream.Close()
      continue
    }

    $rel = $path.TrimStart('/')
    if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
    $file = Join-Path $root ($rel -replace '/', '\')
    if (Test-Path $file -PathType Leaf) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.OutputStream.Close()
  } catch {
    try {
      $errJson = '{"ok":false,"results":[]}'
      $bytes = [System.Text.Encoding]::UTF8.GetBytes($errJson)
      $ctx.Response.StatusCode = 500
      $ctx.Response.ContentType = "application/json; charset=utf-8"
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $ctx.Response.OutputStream.Close()
    } catch {}
  }
}
