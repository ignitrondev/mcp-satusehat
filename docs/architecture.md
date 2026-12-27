# Arsitektur Integrasi SATUSEHAT FHIR R4 (`@ignitrondev/mcp-satusehat`)

Bahasa Indonesia | [English](./architecture.en.md)

## 1. Peta Layanan & Base URL Resmi SATUSEHAT

| Layanan | Development / Sandbox | Staging | Production |
| :--- | :--- | :--- | :--- |
| **OAuth2** | `https://api-satusehat-dev.dto.kemkes.go.id/oauth2/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/oauth2/v1` | `https://api-satusehat.kemkes.go.id/oauth2/v1` |
| **FHIR R4** | `https://api-satusehat-dev.dto.kemkes.go.id/fhir-r4/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/fhir-r4/v1` | `https://api-satusehat.kemkes.go.id/fhir-r4/v1` |
| **KFA v2** | `https://api-satusehat-dev.dto.kemkes.go.id/kfa-v2` | `https://api-satusehat-stg.dto.kemkes.go.id/kfa-v2` | `https://api-satusehat.kemkes.go.id/kfa-v2` |
| **Consent v1** | `https://api-satusehat-dev.dto.kemkes.go.id/consent/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/consent/v1` | `https://api-satusehat.kemkes.go.id/consent/v1` |
| **KYC v1** | `https://api-satusehat-dev.dto.kemkes.go.id/kyc/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/kyc/v1` | `https://api-satusehat.kemkes.go.id/kyc/v1` |

## 2. Relasi 27 Resource FHIR R4

```mermaid
flowchart TD
    ORG["Organization (Fasyankes -> Unit)"] --> LOC["Location (Poli / IGD / Kamar & Bed)"]
    PAT["Patient (IHS via NIK / nik-ibu BBL)"] --> ENC["Encounter (AMB / EMER / IMP)"]
    REL["RelatedPerson (Ibu / Wali)"] --> PAT
    EP["EpisodeOfCare (ANC / PNC / TBC)"] --> ENC
    PRAC["Practitioner (IHS Nakes)"] --> ENC
    LOC --> ENC
    ORG --> ENC

    ENC --> COND["Condition (ICD-10 / SNOMED)"]
    ENC --> OBS["Observation (TTV / Obstetri / APGAR / Stunting / Lab)"]
    ENC --> PROC["Procedure (ICD-9-CM)"]
    ENC --> ALLERGY["AllergyIntolerance"]
    ENC --> IMM["Immunization (Vaksin / ASIK)"]
    ENC --> NUT["NutritionOrder (Diet / PMT)"]
    ENC --> SR["ServiceRequest (Order Lab / Radiologi / Rujuk)"]
    SR --> SPEC["Specimen (SNOMED)"]
    SR --> IMG["ImagingStudy (DICOM PACS)"]
    SR --> DR["DiagnosticReport (Final Lab / Rad)"]
    SPEC --> DR
    IMG --> DR

    MED["Medication (KFA v2: NC / SD)"] --> MREQ["MedicationRequest"]
    ENC --> MREQ
    MREQ --> MDISP["MedicationDispense (context)"]
    MREQ --> MADM["MedicationAdministration (context)"]
    ENC --> MSTAT["MedicationStatement (Rekonsiliasi)"]

    ENC --> COMP["Composition (Resume Medis 18842-5)"]
    COND --> COMP
    COND --> ENC
```

## 3. Arsitektur Produksi SIMRS: Transactional Outbox

Jangan memanggil API SATUSEHAT secara sinkron di thread HTTP klinis. Simpan data klinis + antrean outbox dalam 1 transaksi DB lokal, lalu biarkan worker asinkron mengirim ke SATUSEHAT dengan Redis OAuth2 token cache & exponential backoff retry.
