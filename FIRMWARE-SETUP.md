# Firmware Development Setup

PlatformIO installation and management guide using mise

## Why "mise/uv" Instead of "brew" or "VSCode Extension" that recommended from PlatformIO ?

> **I don't want PlatformIO installed globally on my system.** I'll probably forget everything about PlatformIO after 2 months pass. Project-local installation means:

- no global pollution
- Easy cleanup - just delete `.venv/`
- Isolated - won't affect other projects and System.

For more details on PlatformIO installation methods, see the [official PyPI installation guide](https://docs.platformio.org/en/latest/core/installation/methods/pypi.html).

## Requirements

- [mise](https://mise.run) - Development environment manager
- Python 3.12+ (auto-installed by mise)

## Installation

```bash
# 1. Install Python and uv
mise install

# 2. Install PlatformIO in .venv
mise run install

# 3. Verify
pio --version
```

## Troubleshooting

### PlatformIO build fails with `tool-esptoolpy` mirror errors

**Symptom:** `pio run` hangs or loops with DNS resolution errors for `sin1.contabostorage.com`.

**Cause:** The default `platform = espressif32` tries to download packages from Contabo storage mirrors which may have DNS issues.

**Fix:** In `firmware/platformio.ini`, replace:

```ini
platform = espressif32
```

with:

```ini
platform = https://github.com/pioarduino/platform-espressif32/releases/download/stable/platform-espressif32.zip
```

This uses the [pioarduino](https://github.com/pioarduino/platform-espressif32) community fork which bundles dependencies from GitHub releases, avoiding the broken mirrors.

If you already have a corrupted `tool-esptoolpy` package, clean it first:

```bash
rm -rf ~/.platformio/packages/tool-esptoolpy
```

## Uninstallation

```bash

# Delete .venv directory
rm -rf .venv

# Reinstall if needed
mise install
mise run install
```
