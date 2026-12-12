param(
    [Parameter(Mandatory = $true)]
    [string]$Archive,
    [Parameter(Mandatory = $true)]
    [string]$Destination
)

$ErrorActionPreference = "Stop"
$archivePath = [System.IO.Path]::GetFullPath($Archive)
$destinationPath = [System.IO.Path]::GetFullPath($Destination)
$pathSeparators = [char[]]@([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)
$destinationRoot = $destinationPath.TrimEnd($pathSeparators) + [System.IO.Path]::DirectorySeparatorChar
$stagingPath = Join-Path ([System.IO.Path]::GetTempPath()) ("crafters-overrides-" + [guid]::NewGuid().ToString("N"))
$added = 0
$preserved = 0

try {
    if (-not (Test-Path -LiteralPath $archivePath -PathType Leaf)) {
        throw "No se encontro el archivo de configuraciones: $archivePath"
    }

    New-Item -ItemType Directory -Path $destinationPath -Force | Out-Null
    Expand-Archive -LiteralPath $archivePath -DestinationPath $stagingPath

    Get-ChildItem -LiteralPath $stagingPath -Recurse -File | ForEach-Object {
        $relativePath = $_.FullName.Substring($stagingPath.Length).TrimStart($pathSeparators)
        $targetPath = [System.IO.Path]::GetFullPath((Join-Path $destinationPath $relativePath))

        if (-not $targetPath.StartsWith($destinationRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
            throw "Ruta fuera del directorio de destino en el archivo de configuracion."
        }

        if (Test-Path -LiteralPath $targetPath) {
            $preserved++
        } else {
            New-Item -ItemType Directory -Path (Split-Path -Parent $targetPath) -Force | Out-Null
            Copy-Item -LiteralPath $_.FullName -Destination $targetPath
            $added++
        }
    }

    Write-Output "Configuraciones nuevas instaladas: $added. Archivos existentes preservados: $preserved."
} catch {
    Write-Error $_
    exit 1
} finally {
    if (Test-Path -LiteralPath $stagingPath) {
        Remove-Item -LiteralPath $stagingPath -Recurse -Force
    }
}
