# Alur utama SATUSEHAT (`@ignitrondev/mcp-satusehat`)

Bahasa Indonesia | [English](./business-flows.en.md)

1. **Foundation (`master_org_location`, `patient_practitioner_lookup`, `consent_kyc`)**
   - Registrasi satu kali `Organization` & `Location`; lookup `Patient` (`nik` / `nik-ibu` BBL) + `RelatedPerson` + `Practitioner`; kirim `Consent` (`OPTIN`).
2. **Core RME (`outpatient`, `emergency`, `inpatient`)**
   - `AMB` (Rawat Jalan), `EMER` (IGD), `IMP` (Rawat Inap).
   - Pisahkan Encounter IGD dan Encounter Ranap; tutup Encounter (`PUT finished`) wajib menyertakan `period.end`, `diagnosis[]`, dan `hospitalization.dischargeDisposition` (untuk IGD/Ranap) serta `Composition` (Resume Medis).
3. **Penunjang & Farmasi (`laboratory`, `radiology`, `pharmacy`)**
   - **Lab:** `ServiceRequest → Specimen → Observation (per parameter) → DiagnosticReport`.
   - **Radiologi:** `ServiceRequest (Accession Number) → ImagingStudy (DICOM UID) → Observation → DiagnosticReport`.
   - **Farmasi:** `KFA v2 → Medication (NC/SD) → MedicationRequest → MedicationDispense (context) → MedicationAdministration (bangsal) / MedicationStatement (rekonsiliasi)`.
4. **KIA & Program Nasional (`anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`)**
   - **ANC / PNC / TBC** menggunakan `EpisodeOfCare` untuk mengikat seluruh rangkaian kunjungan berkesinambungan.
   - **INC & Bayi Baru Lahir:** Bayi wajib dibuatkan `Patient` (`nik-ibu`), `RelatedPerson`, dan `Encounter` sendiri sebelum kirim `Observation` APGAR/BB lahir dan `Immunization` HB-0.
   - **Imunisasi (ASIK):** `Immunization` memakai `patient.reference`, kode vaksin KFA, `lotNumber`, dan `protocolApplied[].doseNumberPositiveInt`.
   - **Stunting / Gizi & PTM:** `Observation` antropometri/Z-score atau TD/HbA1c + `Condition` + `NutritionOrder`/`CarePlan`.

[Lihat semua koleksi dan ID workflow](./catalog.md)
