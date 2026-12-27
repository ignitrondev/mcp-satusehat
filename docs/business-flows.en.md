# Core SATUSEHAT workflows

[Bahasa Indonesia](./business-flows.md) | English

1. **Foundation (`master_org_location`, `patient_practitioner_lookup`, `consent_kyc`)**
   - Register `Organization` and `Location` once per facility unit/room/bed; resolve `Patient` (`nik` or `nik-ibu` for newborns), `RelatedPerson`, and `Practitioner`; submit `Consent` (`OPTIN`).
2. **Core EMR (`outpatient`, `emergency`, `inpatient`)**
   - `AMB` (Outpatient), `EMER` (Emergency), `IMP` (Inpatient).
   - Keep Emergency (`EMER`) and Inpatient (`IMP`) encounters separate. Closing an encounter (`PUT finished`) requires `period.end`, `diagnosis[]`, `hospitalization.dischargeDisposition`, and `Composition` (Discharge Summary) for inpatient stays.
3. **Diagnostics & Pharmacy (`laboratory`, `radiology`, `pharmacy`)**
   - **Lab:** `ServiceRequest -> Specimen -> Observation (per analyte) -> DiagnosticReport`.
   - **Radiology:** `ServiceRequest (Accession Number) -> ImagingStudy (DICOM UID) -> Observation -> DiagnosticReport`.
   - **Pharmacy:** `KFA v2 -> Medication (NC/SD) -> MedicationRequest -> MedicationDispense (context) -> MedicationAdministration (ward) / MedicationStatement (home meds)`.
4. **MCH & National Programs (`anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`)**
   - **ANC / PNC / TB** group longitudinal visits under a shared `EpisodeOfCare`.
   - **INC & Newborns:** Register the newborn as a separate `Patient` (`nik-ibu`), link `RelatedPerson`, and open a separate newborn `Encounter` before posting APGAR/birth weight `Observation` and HB-0 `Immunization`.
   - **Immunization (ASIK):** `Immunization` uses `patient.reference`, KFA vaccine code, `lotNumber`, and `protocolApplied[].doseNumberPositiveInt`.
   - **Stunting & Chronic NCD (PTM):** Anthropometry/Z-score or BP/HbA1c `Observation` + `Condition` + `NutritionOrder`/`CarePlan`.

[See all public collections and their workflow IDs](./catalog.md)
