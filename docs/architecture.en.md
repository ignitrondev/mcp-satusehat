# SATUSEHAT FHIR R4 Integration Architecture

[Bahasa Indonesia](./architecture.md) | English

## 1. Official SATUSEHAT Base URLs

| Service | Development / Sandbox | Staging | Production |
| :--- | :--- | :--- | :--- |
| **OAuth2** | `https://api-satusehat-dev.dto.kemkes.go.id/oauth2/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/oauth2/v1` | `https://api-satusehat.kemkes.go.id/oauth2/v1` |
| **FHIR R4** | `https://api-satusehat-dev.dto.kemkes.go.id/fhir-r4/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/fhir-r4/v1` | `https://api-satusehat.kemkes.go.id/fhir-r4/v1` |
| **KFA v2** | `https://api-satusehat-dev.dto.kemkes.go.id/kfa-v2` | `https://api-satusehat-stg.dto.kemkes.go.id/kfa-v2` | `https://api-satusehat.kemkes.go.id/kfa-v2` |
| **Consent v1** | `https://api-satusehat-dev.dto.kemkes.go.id/consent/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/consent/v1` | `https://api-satusehat.kemkes.go.id/consent/v1` |
| **KYC v1** | `https://api-satusehat-dev.dto.kemkes.go.id/kyc/v1` | `https://api-satusehat-stg.dto.kemkes.go.id/kyc/v1` | `https://api-satusehat.kemkes.go.id/kyc/v1` |

## 2. FHIR R4 Resource Graph

```mermaid
flowchart TD
    ORG["Organization (Facility -> Units)"] --> LOC["Location (Clinic / ER / Room & Bed)"]
    PAT["Patient (IHS via NIK / nik-ibu Newborn)"] --> ENC["Encounter (AMB / EMER / IMP)"]
    REL["RelatedPerson (Mother / Guardian)"] --> PAT
    EP["EpisodeOfCare (ANC / PNC / TB)"] --> ENC
    PRAC["Practitioner (Clinician IHS)"] --> ENC
    LOC --> ENC
    ORG --> ENC

    ENC --> COND["Condition (ICD-10 / SNOMED)"]
    ENC --> OBS["Observation (Vitals / OBGYN / APGAR / Stunting / Lab)"]
    ENC --> PROC["Procedure (ICD-9-CM)"]
    ENC --> ALLERGY["AllergyIntolerance"]
    ENC --> IMM["Immunization (Vaccines / ASIK)"]
    ENC --> NUT["NutritionOrder (Diet / PMT)"]
    ENC --> SR["ServiceRequest (Lab / Radiology / Referral)"]
    SR --> SPEC["Specimen (SNOMED)"]
    SR --> IMG["ImagingStudy (DICOM PACS)"]
    SR --> DR["DiagnosticReport (Final Lab / Rad)"]
    SPEC --> DR
    IMG --> DR

    MED["Medication (KFA v2: NC / SD)"] --> MREQ["MedicationRequest"]
    ENC --> MREQ
    MREQ --> MDISP["MedicationDispense (context)"]
    MREQ --> MADM["MedicationAdministration (context)"]
    ENC --> MSTAT["MedicationStatement (Reconciliation)"]

    ENC --> COMP["Composition (Discharge Summary 18842-5)"]
    COND --> COMP
    COND --> ENC
```

## 3. Production SIMRS Pattern: Transactional Outbox

Never call SATUSEHAT synchronously inside clinician HTTP requests. Persist clinical records and an outbox row in a single database transaction, then dispatch asynchronously via a background worker with Redis OAuth2 token caching and exponential backoff retries.
