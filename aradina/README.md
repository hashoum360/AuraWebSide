# أراضينا | Aradina

An independent bilingual website for Egyptian strawberry and broccoli export inquiries. The build lives under aradina/ on the aradina-export branch only. It does not deploy to Pages.

## Try the site

Extract deliverables/Aradina.zip and open index.html. For a local HTTP preview run `python3 -m http.server 8080` in the extracted folder.

## Build from source

Run these commands inside this folder with a C++17 compiler, Python 3 and Chromium dependencies available.

```sh
python3 build.py
python3 audit.py
python3 -m pip install playwright
python3 -m playwright install chromium
python3 test_ui.py
python3 verify.py
```

The renderer and browser viewer are adapted from [SAQL](https://github.com/Pythonation/saql-3d-stores). See LICENSE-SAQL. Both crops use original procedural meshes defined in product.cpp. Camera and variant settings live in views.json and greens.json. The build produces generated/build.json with asset provenance. The browser uses WebGL 2 and falls back to stills from the same native renderer. Google Fonts are optional.

## Before accepting inquiries

Set salesEmail in aradina.js to a verified business address to enable the mail client link. Currently users can copy or download their request. Nothing is transmitted automatically. Only crop selections, format and quantities are saved in local storage. Requested formats and quantities remain subject to availability. Confirm contact details, the English name and product specifications before publishing.
