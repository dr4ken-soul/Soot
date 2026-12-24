# MYC25Q4 flaring-paper reproducibility dataset

## Dataset identification

- Supplement version: **1.0**
- Release date: **2026-10-02**
- Catalog version: **MYC25Q4**
- License: **CC BY-NC 4.0** (https://creativecommons.org/licenses/by-nc/4.0/). Commercial use requires permission from the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines.
- Citation (this dataset): Zhizhin, M.; Ghosh, T.; Gleason, G.; Elvidge, C.D.; Bazilian, M. VIIRS Nightfire Upstream Gas-Flaring Volumes, 2012–2025: Annual Site, Country and Global Records and Monthly Series (MYC25Q4), Version 1.0 [Data set]. Zenodo, 2026. https://doi.org/10.5281/zenodo.23091822
- Related article: Zhizhin, M.; Ghosh, T.; Gleason, G.; Elvidge, C.D.; Bazilian, M. From Site-Level Detections to Monthly and Annual National Totals: Multiyear VIIRS Nightfire Estimates of Global Gas Flaring. Remote Sens. 2026, under review.

For commercial licensing, sponsored research, or other uses not clearly covered by CC BY-NC 4.0, contact the Earth Observation Group at Colorado School of Mines at eog@mines.edu.

## Scope

This supplement contains the minimal tabular data needed to reproduce the principal annual, monthly, persistence, calibration, catalog-aging, cross-satellite, cloud-sensitivity, and regional validation results in the MYC25Q4 flaring paper.

The site-level file is a complete 2012-2025 panel over the fixed **27,229-site upstream taxonomy population**.

**Sites added in the 2025Q4 catalog update.** 1,973 upstream sites added in the catalog update from MYC25Q1 to MYC25Q4 were processed for 2025 only. They can be identified as the sites with `n_clear` = 0 in 2024 (equivalently, in every year 2012-2024); their 2012-2024 rows, including `regime` = `insufficient_observations`, mean "not processed", not "not observed". In 2025 they contribute 3.7 BCM (2.2%) of the global total.

John Zink instantaneous flow-rate calibration slope: **0.0116 BCM/(year·MW)**.

## Units and 2012 coverage

Annual `bcm` fields are **BCM annual volumes**, not flow-rate units. Monthly `bcm` fields are **BCM integrated over the calendar month**. The working MYC25Q4 flare-month product stores a month-specific annualized rate; the supplement converts it as:

`BCM_month = BCM_per_year × days_in_month / days_in_year`

using 365 or 366 days as appropriate.

**2012 is a partial-observation year.** The VIIRS record begins in March 2012. Annual 2012 volumes are full-year estimates from the annual estimator using the available March-December clear observations; they therefore extrapolate the observed March-December mean over the annual reporting period. Monthly 2012 records begin with the available observations and do not create January-February monthly observations.

## Country assignment and custom codes

MYC25Q4 source aliases are canonicalized as `SAUCROP -> SAU` and `KWTCROP -> KWT`. `SAUKWTNZ` denotes the Saudi-Kuwait Neutral Zone. A neutral-zone flare remains one site with code `SAUKWTNZ` in the site table, but its additive values are split 50:50 between `SAU` and `KWT` in country-level tables.

**Because of that 50:50 neutral-zone allocation, `annual_country.csv:n_active` is an allocation-weighted site count and can be fractional** (for example, a country total may end in `.5`). This is intentional; it does not represent half of a physical flare.

The literal `-` code is retained as the catalog's Australia-Timor-Leste joint-area code. `country_codes.csv` provides names and treatment notes for all standard and custom codes used by the archive.

## Observation definitions

**Clear overpass.** A satellite overpass is accepted as clear when the site location falls inside a valid VIIRS M-band pixel (excluding bow-tie-deleted pixels), the observation is nighttime with solar zenith angle > 97 degrees, and the VIIRS Cloud Mask classifies the pixel as **confidently clear or probably clear**.

**Valid detection.** A VNF detection assigned to the site's detection-association basin with a radiant-heat estimate.

**Observable month.** A month with at least one accepted clear overpass or at least one valid flare detection.

**Persistence regime.** A regime is assigned only when a site-year has at least 8 observable months and 12 accepted clear observations. Let Aobs = months_detected / months_observable. Persistent: Aobs >= 0.80; intermittent: 0.20 <= Aobs < 0.80; sporadic: 0 < Aobs < 0.20; undetected: sufficient coverage and Aobs = 0; otherwise insufficient_observations.

## Satellite-specific series and comparison windows

The primary `bcm` series is the native `sat=all, algo=pooled` product. Satellite-specific columns are diagnostics and are never added to form the pooled record.

The pooled record uses SNPP only from March 2012 through December 2020. NOAA-20 observations enter the pooled record in **January 2021** and NOAA-21 observations in **January 2024**. Satellite-specific NOAA-20 series are therefore available for **2021-2025** (annual and monthly) and NOAA-21 series for **2024-2025**.

The paper's SNPP/NOAA-20 comparison uses **2021-2025**; the three-satellite comparison uses **2024-2025**.

The following documented satellite-months are excluded from satellite-specific monthly comparisons:

- SNPP: August 2022
- SNPP: June 2024
- SNPP: July 2024
- NOAA-20: February 2025

`annual_global.csv` also provides `bcm_pooled_no_noaa21` for 2024-2025. It is reconstructed from SNPP + NOAA-20 as an observation-weighted pooled estimate at flare-year level, allowing the paper's NOAA-21 pooled effect to be reproduced. It is not obtained by subtracting the NOAA-21 standalone estimate.

## Legacy series

`annual_global.csv:bcm_legacy` is the **legacy annual upstream VNF series used in the paper's legacy-reconciliation comparison**. It retains the legacy product's own source population, source attribution, processing, satellite sampling, aggregation, and calibration. It is therefore a reconciliation/reference series, not a John-Zink recalculation of the MYC25Q4 population and not a like-for-like accuracy benchmark.

`bcm_myc21_subset`, in contrast, is a counterfactual made from the current MYC25Q4 records and current John Zink calibration, restricted to current sources traceable to MYC21.

## Cloud-treatment sensitivity

`bcm_total_night` uses the same country allocation as the clear-view series. The total-night series is a sensitivity comparison, not an uncertainty bound and not a preferred estimator.

## Regional validation

`monthly_validation_regions.csv` contains Texas Permian, Eagle Ford, and **New Mexico statewide**, the three primary regions used in the current paper. It also includes `New Mexico Lea-Eddy (sensitivity)`. The Lea-Eddy MYC polygon is compared with OCD districts 1+2 and is explicitly labeled as a sensitivity series because the administrative envelopes are not identical.

## Files

- `annual_flare_site_records.csv`: one row per MYC25Q4 upstream site-year.
- `annual_country.csv`: country-year sensitivity/calibration quantities plus reconciliation fields.
- `annual_global.csv`: annual satellite, NOAA-21 counterfactual, total-night, calibration, legacy, and MYC21-subset series.
- `monthly_global.csv`: global pooled and satellite-specific monthly series plus clear-overpass support.
- `monthly_selected_countries.csv`: Russia, Iraq, Venezuela, Libya, and Iran monthly series.
- `monthly_validation_regions.csv`: VNF and public reported monthly regional validation volumes.
- `country_codes.csv`: standard and custom country-code lookup.
- `data_dictionary.csv`: machine-readable column definitions.
- `CHECKSUMS.sha256`: SHA-256 checksums of the eight CSV files.

Coordinates in the public site table are rounded to four decimal places.

## Integrity

SHA-256 checksums of the eight CSV files are listed in `CHECKSUMS.sha256`. Verify with `sha256sum -c CHECKSUMS.sha256` (Linux) or `shasum -a 256 -c CHECKSUMS.sha256` (macOS). Zenodo also lists an MD5 checksum for every file.
