# Label Generator

**English** · [Русский](README.ru.md) · [简体中文](README.zh-CN.md)

A lightweight, offline Chrome/Edge extension and standalone HTML utility for making printable QR, GS1 DataMatrix and Code 128 labels. Intended for inventory and label-printing workflows.

**Current version: 4.2.7** · [Try online](https://iterforma.github.io/label-generator/)

**New in 4.2.7:** corrects an ECC200 DataMatrix padding boundary without changing data, label dimensions, or the caption. The 4.2.6 compact batch-print mechanism is retained.

## Features

- Two identical QR codes with an optional, automatically sized custom label and a centered human-readable caption.
- GS1 DataMatrix with a thin human-readable caption for existing marking codes.
- Code 128 and a compact multi-code label: five QR codes, two Code 128 barcodes, one value.
- Vector SVG and PNG exports; single and batch printing.
- 24 paper presets, custom sizes, and Russian, English and Simplified Chinese UI.
- Works locally with no network calls or extension permissions. Settings and optional label heading are stored locally; barcode values are not persisted by the app.

## Install

1. Download the source (Code → Download ZIP) and extract it.
2. Open chrome://extensions (or edge://extensions) and enable developer mode.
3. Choose **Load unpacked** and select the extracted directory containing manifest.json.
4. Open the extension. The ↗ button opens the current generator in a regular browser tab.

Alternatively, open index.html directly in Chrome/Edge; no extension installation is required.

## Print

Enter your own value or existing GS1 code. Choose SVG for vector output, or PNG for raster output. For batches, enter separate values on new lines (QR and Code 128 also accept commas). Select paper size in Settings and match the actual printer driver settings. Start at 100% scale with zero margins; print and scan a sample before running a batch.

This utility does not issue official GS1 marking identifiers. Scanner readability depends on the barcode content, media, printer and size. The automated tests are not a physical print quality certification.

## Development

The generator has no runtime dependencies or build step. To run the offline smoke tests, use Node.js 20+:

```sh
node smoke-test.js
```

The test covers encoder invariants, custom paper size, multilingual settings, and mocked new-tab state transfer. Contributions and reproducible bug reports are welcome. Use synthetic values in issue reports; never attach private or production marking codes.

## License

Original project code: MIT (LICENSE). The QR implementation incorporates the MIT-licensed QRCode for JavaScript by Kazuhiko Arase, bundled from qrcode-terminal. Third-party notices and license texts are in LICENSE.txt and APACHE-LICENSE.txt. No affiliation with GS1 or marketplace operators is implied.
