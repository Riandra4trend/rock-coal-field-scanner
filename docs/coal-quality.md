# Coal quality method

A phone photo cannot measure calorific value. The coal estimate in this prototype comes from field measurements (total moisture, ash and volatile matter from a portable kit, optionally sulfur, fixed carbon or an ultimate analysis), converted between bases with the relationships of the standards and mapped to the lab's gross calorific value by a regression fitted on the site's own field-to-lab pairs. Every number carries its basis, its unit and an interval, and the app says "Indicative screening, not an assay" on every screen.

Standards are cited by name and number only: ISO 1170 and ASTM D3180 (calculating analyses to different bases), ISO 1928 (gross and net calorific value), ASTM D388 (classification of coals by rank). No text is reproduced from them.

Code: `api/src/field_scanner/coal/`. Tests: `api/tests/coal/`.

## Reporting bases

| Key | Basis | Moisture of the basis |
| --- | --- | --- |
| `ar` | As received | Total moisture (TM) |
| `ad` | Air dried | Air-dried moisture (M_ad, the lab's analysis moisture) |
| `d` | Dry | None |
| `daf` | Dry, ash free | None, and no ash |

Any quantity other than moisture (ash, volatile matter, fixed carbon, sulfur, calorific value) is moved to the dry basis by dividing out the moisture of its basis, and to the dry, ash-free basis by also dividing out the dry ash:

- `x_d = x_ar * 100 / (100 - TM) = x_ad * 100 / (100 - M_ad)`
- `x_daf = x_d * 100 / (100 - A_d)`

`bases.py` routes every conversion through the dry basis with one factor per basis (`x_target = x_source * f(source) / f(target)`), so all twelve pairs share one implementation. Air dried to dry, ash free then comes out as `x_ad * 100 / (100 - M_ad - A_ad)`, the familiar expression; a Hypothesis test checks that identity and a round trip for every pair of bases over random moistures and ashes. A missing moisture or ash raises a typed validation error that names the field, so the API answers `422` with `{"loc": ["total_moisture"], ...}` instead of guessing.

Fixed carbon is never typed by hand: the standards define it by difference, `FC = 100 - M - A - VM`. A field kit that reports fixed carbon is accepted only when the four values close to 100 per cent within 0.5 points (`proximate.py`); the app applies the same check before saving.

## Units

The kilocalorie is the International Table calorie (4.1868 J), as used in coal trade and in ISO 1928, so 1 kcal/kg is 4.1868 J/g and exactly 1.8 Btu/lb (1 Btu/lb is 2.326 J/g). `units.py` converts between kcal/kg, MJ/kg, J/g and Btu/lb, and the tests check the round trips and the constants.

## GAR, GAD and NAR

The calorific expressions of Indonesian coal trade, all in kcal/kg:

- GAR, gross as received, and GAD, gross air dried, are the same gross value on two moisture bases: `GAR = GAD * (100 - TM) / (100 - M_ad)` (`trade.py`)
- NAR, net as received, subtracts the latent heat of the moisture and of the water formed from the coal's hydrogen, so it cannot be scaled from GAR. `net.py` implements the ISO 1928 net value at constant pressure, `q_net = [q_gr,d - 212.2 H_d - 0.8 (O_d + N_d)] * (1 - 0.01 M) - 24.43 M` in J/g, with hydrogen, oxygen and nitrogen on the dry basis. On the as-received basis in kcal/kg this reads `NAR = GAR - 50.68 H_ar - 5.835 TM` (plus the small oxygen and nitrogen term), and a property test checks the two forms agree

When the field record carries an ultimate analysis, NAR uses its hydrogen. Otherwise NAR is a range built from the site's own lab hydrogen history: the lower end applies the highest hydrogen on file to the lower end of GAR, the upper end the lowest hydrogen to the upper end, and the note says how many lab results the range rests on. A site with no hydrogen result gets no NAR, with a note saying why.

## Dulong cross-check

When an ultimate analysis is supplied, `dulong.py` adds Dulong's formula as a cross-check: `HHV [MJ/kg] = 33.83 C + 144.3 (H - O/8) + 9.42 S`, with mass fractions on one basis (the dry basis here). It assumes the oxygen is already bound to hydrogen and degrades as oxygen rises, which is the low-rank coal Indonesian sites mine, so it is shown beside the calibrated estimate and never replaces it.

## The site calibration

The estimate of record is a linear regression of the lab's GAR on three field features: dry, ash-free volatile matter, total moisture and as-received ash (`estimator.py`, `calibration.py`).

- Ordinary least squares through a QR decomposition, refusing a design that does not vary enough to fit
- A Student-t prediction interval for every new sample, `y_hat +/- t(1 - (1 - level) / 2, n - p) * s * sqrt(1 + x (X'X)^-1 x')`, so the interval widens away from the field values the site has actually measured. A test checks it against the textbook single-predictor formula, and a 600-trial simulation checks that a 90 per cent interval covers between 86 and 94 per cent of new points
- Fitted on field-to-lab pairs, not on lab values alone, so the interval absorbs the field kit's own moisture and ash error
- No literature default. Until the site has enough pairs (eight by default, `SCANNER_MIN_CALIBRATION_PAIRS`), the estimate returns no calorific value and says how many lab results it needs
- Every lab import refits the calibration as a new version; old versions stay, and each estimate keeps the version it was made with, so a refit never rewrites what the field team saw
- Each version records a leave-one-pit-block-out check, because neighbouring samples are correlated and ordinary leave-one-out would flatter the model

Why GAR and not the dry, ash-free value converted with the field moisture: that alternative looks cleaner, but the field moisture error then enters through the conversion and is missing from the interval. `field_scanner.demo.interval_study` simulates both on the synthetic coal model (`npm run study:intervals`, result in `docs/results/interval-study.json`): at a nominal 90 per cent, the GAR fit covered the lab GAR in 92.3 per cent of 3,000 new samples with 20 calibration pairs and 90.7 per cent with 60 pairs, while the converted dry, ash-free fit covered 84.7 and 77.6 per cent, getting worse as the site collects more pairs because its interval shrinks while the conversion error does not. Both numbers come from synthetic data only.

The other bases are converted from the GAR interval with the field moisture and ash; interval end points convert the same way because each conversion is a positive factor.

## Rank by ASTM D388

`rank.py` and `rank_estimate.py`:

- Coals with 69 per cent or more dry, mineral-matter-free fixed carbon are ranked by fixed carbon alone: meta-anthracite from 98, anthracite from 92, semianthracite from 86, low volatile bituminous from 78, medium volatile bituminous from 69
- The rest are ranked by moist, mineral-matter-free gross calorific value in Btu/lb: high volatile A bituminous from 14,000, B from 13,000, C from 11,500, then 10,500 to 11,500 is high volatile C bituminous if agglomerating and subbituminous A if not, subbituminous B from 9,500, subbituminous C from 8,300, lignite A from 6,300, lignite B below
- Mineral-matter-free values come from the Parr formulas: `FC_dmmf = (FC - 0.15 S) / (100 - (M + 1.08 A + 0.55 S)) * 100` and `Btu_moist,mmf = (Btu - 50 S) / (100 - (1.08 A + 0.55 S)) * 100`
- "Moist" means the coal's natural bed moisture without surface water. The estimate uses the site's median equilibrium moisture from its lab results as the bed moisture; without one it falls back to total moisture and says that this can include surface water and understate rank
- Sulfur comes from the field measurement, else the site's median lab sulfur, else zero, and the result says which
- Agglomerating character cannot be seen in a photo. When it is unknown and decides the group (the 10,500 to 11,500 band, or an anthracitic coal that may be agglomerating), both candidates are returned
- The whole calorific interval is classified, not just its centre: the result lists the group at the estimate and every group the interval reaches, lowest rank first

The tests pin every boundary on both sides (for example 13,000.0 and 12,999.9 Btu/lb, 69.0 and 68.99 per cent fixed carbon), the agglomerating cases, the Parr worked examples and the interval behaviour.
