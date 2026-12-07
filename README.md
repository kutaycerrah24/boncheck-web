# BonCheck Prototype

BonCheck is a browser-based prototype for finding weekly offers and leaflets from selected retailers in Germany. The web interface lives in `dist`, and `scripts/refresh.py` collects offer data from the retailers' websites.

[Open BonCheck in your browser](https://kutaycerrah24.github.io/boncheck-web/)

## Run locally

```sh
python -m http.server 3000 --directory dist
```

Open `http://localhost:3000` in your browser. The app loads the latest saved data from `dist/data/offers.json`. It supports German and English, light and dark modes, retailer themes, search, favourites, and postal code and date filters.

## Refresh offer data

```sh
python -m pip install -r requirements.txt
python scripts/refresh.py
```

The script reads offer pages for selected REWE and EDEKA branches in Würzburg and for Aldi Nord, Aldi Süd, Penny, Kaufland, and Rossmann. For REWE, it imports offers that are directly available on the public page. Offer cards show branch details, validity dates, and app or account requirements when the source provides them. For Aldi Nord offers with an unspecified end date, check the retailer's page. The app links to the official offer pages for other retailers.

## Daily GitHub Actions refresh

[The workflow](.github/workflows/pages.yml) is scheduled to check for offers every day at 05:17 UTC. It saves the refreshed data to `main` and deploys `dist` to GitHub Pages. If a source is unavailable, the workflow keeps its last successful results. To run an extra update, open **Actions → Refresh BonCheck and publish Pages → Run workflow**.

## Image credits

The homepage photo comes from [Pexels](https://www.pexels.com/photo/eco-friendly-packaging-with-fresh-vegetables-31031843/). Product photos come from their respective offer pages. Retailer logo sources are listed in [the logo credits](dist/assets/logos/SOURCES.md).
