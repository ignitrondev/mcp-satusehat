# Katalog integrasi SATUSEHAT

Sumber utama adalah [SATUSEHAT PUBLIC](https://www.postman.com/satusehat/workspace/satusehat-public/overview) dan [indeks interoperabilitas Kemenkes](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/).

Gunakan ID di bawah pada `satusehat_get_workflow`. Setiap alur merangkum satu jalur penggunaan. Daftar `resources` mencakup seluruh target langsung yang ditemukan dalam koleksi, termasuk langkah opsional dan variasi kasus. Periksa sumber terkait untuk menentukan urutan dan kewajiban per modul.

## Alur

| ID | Koleksi atau alur lokal | Revisi Postman (UTC) | Target langsung |
| --- | --- | --- | ---: |
| `fhir_examples` | [00. FHIR Resource - Contoh Penggunaan](https://www.postman.com/satusehat/satusehat-public/collection/30206597-3e0ded1b-e3c9-4047-8a0f-a28932071dff) | 2025-08-07 | 33 |
| `outpatient` | [01. Pelayanan - Rawat Jalan](https://www.postman.com/satusehat/satusehat-public/collection/45553805-db19c0ef-3331-4c48-b0db-55cbe5f19a5c) | 2026-10-01 | 33 |
| `inpatient` | [02. Pelayanan - Rawat Inap](https://www.postman.com/satusehat/satusehat-public/collection/45553805-1e597585-2230-411e-a1d8-fca742fdbae0) | 2026-10-01 | 33 |
| `emergency` | [03. Pelayanan - IGD](https://www.postman.com/satusehat/satusehat-public/collection/45553805-8cd9d635-c239-47cf-a4d6-5b67f96a18f8) | 2026-12-03 | 31 |
| `pharmacy` | [04. Pelayanan - Farmasi](https://www.postman.com/satusehat/satusehat-public/collection/45553805-92588bac-d025-41e6-8f2b-129a74703795) | 2026-12-02 | 11 |
| `anc_pregnancy` | [06. Use Case - Antenatal Care (ANC)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-17a6fab1-d9a7-4c23-ad50-4f2ab2c5b976) | 2026-12-02 | 18 |
| `inc_delivery` | [07. Use Case - Intranatal Care (INC)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-1f93805e-2d2b-4494-9afb-60477eaf9a4d) | 2026-12-02 | 15 |
| `pnc_postnatal` | [08. Use Case - Postnatal Care (PNC)](https://www.postman.com/satusehat/satusehat-public/collection/30206597-b1f10ccc-f97f-4d64-9fdf-49c5c0b04e25) | 2025-08-07 | 19 |
| `neonatus` | [09. Use Case - Neonatus](https://www.postman.com/satusehat/satusehat-public/collection/45553805-bf293c60-f1f8-4d85-927b-00b01ee7d1c2) | 2026-12-02 | 18 |
| `congenital_hypothyroidism` | [10. Use Case - Skrining Hipotiroid Kongenital (SHK)](https://www.postman.com/satusehat/satusehat-public/collection/27201552-d0fa3e66-628f-48ea-93fa-0f0ab0342127) | 2025-08-07 | 14 |
| `maternal_perinatal_death` | [11. Use Case - Kematian Maternal dan Perinatal](https://www.postman.com/satusehat/satusehat-public/collection/30206597-08add5db-135b-4b9b-9f20-31bc95cc3e02) | 2025-08-07 | 10 |
| `mtbs` | [12. Use Case - MTBS Prioritas](https://www.postman.com/satusehat/satusehat-public/collection/45553805-7a916c15-f81c-464a-a4cf-7f50ea42ef72) | 2026-12-02 | 14 |
| `immunization` | [13. Use Case - Imunisasi](https://www.postman.com/satusehat/satusehat-public/collection/27201552-32483086-7ab6-4087-a3a6-e7a7c706e84a) | 2025-08-07 | 10 |
| `stunting_nutrition` | [14. Use Case - Gizi](https://www.postman.com/satusehat/satusehat-public/collection/30206597-bc5a78f8-4833-469c-8354-6cf010a6098c) | 2025-08-07 | 20 |
| `child_development` | [15. Use Case - Tumbuh Kembang](https://www.postman.com/satusehat/satusehat-public/collection/30206597-5d4d0101-c665-4cb4-9b19-3f9470f24eeb) | 2025-08-07 | 17 |
| `adolescent_health` | [16. Use Case - Pelayanan Kesehatan Peduli Remaja (PKPR) Luar Gedung](https://www.postman.com/satusehat/satusehat-public/collection/30206597-6e5769e6-029c-4532-be9d-2259332124e3) | 2025-08-07 | 12 |
| `covid_immunization` | [18. Use Case - Imunisasi Covid 19](https://www.postman.com/satusehat/satusehat-public/collection/30206597-0237cf38-b2bd-456f-939d-f839cbb28371) | 2025-08-07 | 11 |
| `ptm_chronic` | [19. Use Case - Skrining PTM](https://www.postman.com/satusehat/satusehat-public/collection/30206597-c07d2640-1496-49f6-8379-bf44522b9b3b) | 2025-08-07 | 19 |
| `cancer_registry` | [20. Use Case - Registrasi Kanker](https://www.postman.com/satusehat/satusehat-public/collection/30206597-1ab7a4f2-071c-4c25-b548-c260888b633d) | 2025-08-07 | 18 |
| `cardiac_registry` | [21. Use Case - Simplifikasi Registrasi Jantung](https://www.postman.com/satusehat/satusehat-public/collection/45553805-1103bc50-c157-479a-a9c8-28b2f6027f2c) | 2026-10-09 | 23 |
| `stroke_registry` | [22. Use Case - Simplifikasi Registrasi Stroke](https://www.postman.com/satusehat/satusehat-public/collection/45553805-0b8c9252-0523-48f9-8917-fd518140d5d9) | 2026-10-09 | 22 |
| `uronephrology_registry` | [23. Use Case - Registrasi Uronefrologi](https://www.postman.com/satusehat/satusehat-public/collection/30206597-fe5e8e89-e122-48d6-aab2-eecc432c9795) | 2025-08-07 | 22 |
| `dental` | [24. Use Case - Gigi](https://www.postman.com/satusehat/satusehat-public/collection/30206597-180bab87-bfd1-4a01-9ab5-2cfb033089d1) | 2025-08-07 | 19 |
| `private_insurance` | [25. Use Case - Modul Klaim (Asuransi Swasta)](https://www.postman.com/satusehat/satusehat-public/collection/42907689-fe6a0af5-1dba-47de-af6d-d14963591eb0) | 2026-01-23 | 40 |
| `bpjs_claims` | [26. Use Case - Modul Klaim (BPJS-K)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-4d40750f-205c-48ab-b0b4-8fa6f085adb0) | 2026-09-03 | 37 |
| `patient_referral` | [30. Use Case - Rujukan Pasien](https://www.postman.com/satusehat/satusehat-public/collection/45553805-49494094-6b20-457f-8fe1-72cc40928114) | 2026-12-02 | 22 |
| `eye_registry` | [31. Use Case - Registrasi Mata](https://www.postman.com/satusehat/satusehat-public/collection/30206597-d6be2311-5fa1-44c9-b3ac-2effd8fe2b1d) | 2025-08-07 | 21 |
| `ear_registry` | [32. Use Case - Registrasi Telinga](https://www.postman.com/satusehat/satusehat-public/collection/42907689-adc25041-0e01-42ad-878e-bb613307be47) | 2026-01-26 | 25 |
| `tuberculosis` | [34. Use Case - Tuberkulosis](https://www.postman.com/satusehat/satusehat-public/collection/30206597-f29fae5b-350e-4598-932e-02218bb01e8c) | 2025-08-07 | 21 |
| `hiv` | [36. Use Case - HIV](https://www.postman.com/satusehat/satusehat-public/collection/42907689-b1c34f98-a553-417d-9406-ace4dfe18cd9) | 2025-11-24 | 12 |
| `geriatrics` | [42. Use Case - Geriatri (Kesehatan Lansia)](https://www.postman.com/satusehat/satusehat-public/collection/42907689-ce429970-5d62-415a-9a49-e527ea69b324) | 2026-01-26 | 22 |
| `smoking_cessation` | [43. Use Case - Upaya Berhenti Merokok (UBM)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-4566a7b8-89c5-4526-8f80-8583ff91f16f) | 2025-11-24 | 16 |
| `rabies` | [46. Use Case - Zoonosis: Gigitan Hewan Penular Rabies (GHPR)/Rabies](https://www.postman.com/satusehat/satusehat-public/collection/45553805-e4305b38-30f5-46e2-9ef9-98621a8cb0aa) | 2025-11-24 | 14 |
| `anthrax` | [47. Use Case - Anthrax](https://www.postman.com/satusehat/satusehat-public/collection/42907689-510b3f3b-58d9-4c95-8fe9-adb664a212b0) | 2026-01-26 | 17 |
| `death_certificate` | [48. Use Case - Sertifikat Medis Penyebab Kematian (SMPK)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-2238f433-26eb-47ed-9595-2e72df6fe023) | 2026-12-18 | 9 |
| `birth_registration` | [49. Use Case - Data Kelahiran](https://www.postman.com/satusehat/satusehat-public/collection/45553805-e77dfeea-9fec-4bb6-93f7-164929e60f6f) | 2026-08-26 | 11 |
| `electronic_signature` | [51. Use Case - TTE](https://www.postman.com/satusehat/satusehat-public/collection/45553805-a660faa5-8bee-47a2-b3a9-fd94ef3c271f) | 2026-12-15 | 10 |
| `blood_services` | [52. Use Case - UPD](https://www.postman.com/satusehat/satusehat-public/collection/45553805-e2559439-3402-4417-bb30-78f2834bb5f8) | 2026-12-03 | 14 |
| `medical_checkup` | [53. Use Case - Medical Check Up (MCU)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-bd198aab-2593-44be-a00f-7333502017d6) | 2026-10-05 | 20 |
| `dicom_router` | [Additional: Set-up DICOM Router](https://www.postman.com/satusehat/satusehat-public/collection/30206597-774d767a-100f-4a57-b414-150489ec877a) | 2025-08-07 | 0 |
| `master_data` | [Master Data API - APIGEE (v2.0) (PUBLIC)](https://www.postman.com/satusehat/satusehat-public/collection/45553805-0642f7e0-aee9-4bba-b1fd-2342818d6bc7) | 2026-08-10 | 0 |
| `kptl` | [Master Data API - KPTL](https://www.postman.com/satusehat/satusehat-public/collection/45553805-aa1dcad3-8a16-4b4d-bcbc-9fecbce4dfcf) | 2025-11-24 | 0 |
| `rme_exchange` | [SATUSEHAT RME](https://www.postman.com/satusehat/satusehat-public/collection/45553805-3b1038e0-978b-4804-b567-bba649690c2a) | 2026-09-04 | 0 |
| `consent_kyc` | Alur General Consent (OPTIN/OPTOUT) & Verifikasi KYC Pasien | — | — |
| `laboratory` | Playbook Laboratorium (Order → Spesimen → Hasil → Laporan Final) | — | — |
| `master_org_location` | Setup Master Organization & Location Fasyankes (Prasyarat Satu Kali) | — | — |
| `patient_practitioner_lookup` | Resolusi IHS Number Patient, Bayi Baru Lahir (nik-ibu), Practitioner & RelatedPerson | — | — |
| `radiology` | Playbook Radiologi & Pencitraan (Order → ImagingStudy → Expertise) | — | — |

## Target

Method menunjukkan operasi yang teramati pada request publik. Ketersediaan akses bergantung pada layanan dan kredensial. Kolom kosong berarti tidak ditemukan request langsung pada snapshot. Lihat `sources.kemkes.fieldPaths` untuk daftar path dan `markedPaths` untuk penanda bintang pada judul dokumentasi. Penanda pada anak elemen dapat bergantung pada keberadaan induk dan konteks modul.

| Target | Format | Method Postman | Revisi Kemenkes |
| --- | --- | --- | --- |
| [Account](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/account/) | FHIR | PATCH, POST | 15 Desember 2024 |
| [AllergyIntolerance](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/allergy-intolerance/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [BillingStatus](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/billing-status/) | SATUSEHAT JSON | POST | 15 Desember 2024 |
| [BiologicallyDerivedProduct](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/biologically-derived-product/) | FHIR | GET, POST, PUT | 1 Desember 2026 |
| [BodyStructure](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/body-structure/) | FHIR | — | 6 November 2026 |
| [Bundle](https://www.postman.com/satusehat/satusehat-public/collection/45553805-db19c0ef-3331-4c48-b0db-55cbe5f19a5c) | FHIR | POST | — |
| [CarePlan](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/care-plan/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [ChargeItem](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/charge-item/) | FHIR | GET, POST | 15 Desember 2024 |
| [ChargeItemDefinition](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/charge-item-definition/) | FHIR | — | 15 Desember 2024 |
| [ChargeItemResponse](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/charge-item-response/) | SATUSEHAT JSON | POST | 15 Desember 2024 |
| [Claim](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/claim/) | FHIR | GET, POST | 15 Desember 2024 |
| [ClaimResponse](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/claim-response/) | FHIR | GET, POST | 15 Desember 2024 |
| [ClinicalImpression](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/clinical-impression/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Communication](https://www.postman.com/satusehat/satusehat-public/collection/42907689-fe6a0af5-1dba-47de-af6d-d14963591eb0) | FHIR | POST | — |
| [CommunicationRequest](https://www.postman.com/satusehat/satusehat-public/collection/42907689-fe6a0af5-1dba-47de-af6d-d14963591eb0) | FHIR | POST | — |
| [Composition](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/composition/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Condition](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/condition/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Consent](https://www.postman.com/satusehat/satusehat-public/collection/45553805-a660faa5-8bee-47a2-b3a9-fd94ef3c271f) | FHIR | POST | — |
| [Coverage](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/coverage/) | FHIR | GET, POST, PUT | 15 Desember 2024 |
| [CoverageEligibilityRequest](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/coverage-eligibility-request/) | FHIR | GET, POST | 15 Desember 2024 |
| [CoverageEligibilityResponse](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/coverage-eligibility-response/) | FHIR | GET, POST | 15 Desember 2024 |
| [Device](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/device/) | FHIR | POST | 30 Oktober 2026 |
| [DeviceDispense](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/device-dispense/) | FHIR | POST | 6 November 2026 |
| [DeviceRequest](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/device-request/) | FHIR | POST | 6 November 2026 |
| [DeviceUseStatement](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/device-use-statement/) | FHIR | POST | 6 November 2026 |
| [DiagnosticReport](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/diagnostic-report/) | FHIR | GET, PATCH, POST, PUT | 2 Desember 2025 |
| [DocumentReference](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/document-reference/) | FHIR | GET, POST | 15 Desember 2024 |
| [Encounter](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/encounter/) | FHIR | GET, PATCH, POST, PUT | 6 November 2026 |
| [Endpoint](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/endpoint/) | FHIR | — | 15 Desember 2024 |
| [EpisodeOfCare](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/episode-of-care/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [FamilyMemberHistory](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/family-member-history/) | FHIR | POST | 15 Desember 2024 |
| [Goal](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/goal/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [ImagingStudy](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/imaging-study/) | FHIR | GET, POST, PUT | 15 Desember 2024 |
| [Immunization](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/immunization/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Invoice](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/invoice/) | FHIR | POST | 15 Desember 2024 |
| [Location](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/location/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Medication](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/medication/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [MedicationAdministration](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/medication-administration/) | FHIR | POST | 15 Desember 2024 |
| [MedicationDispense](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/medication-dispense/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [MedicationRequest](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/medication-request/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [MedicationStatement](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/medication-statement/) | FHIR | GET, POST | 15 Desember 2024 |
| [NutritionOrder](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/nutrition-order/) | FHIR | POST | 15 Desember 2024 |
| [Observation](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/observation/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Organization](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/organization/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Patient](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/patient/) | FHIR | GET, PATCH, POST | 15 Desember 2024 |
| [PaymentNotice](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/payment-notice/) | FHIR | GET, POST | 15 Desember 2024 |
| [PaymentReconciliation](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/payment-reconciliation/) | FHIR | GET, POST | 15 Desember 2024 |
| [Practitioner](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/practitioner/) | FHIR | GET | 15 Desember 2024 |
| [PractitionerRole](https://www.postman.com/satusehat/satusehat-public/collection/45553805-49494094-6b20-457f-8fe1-72cc40928114) | FHIR | GET | — |
| [Procedure](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/procedure/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Provenance](https://www.postman.com/satusehat/satusehat-public/collection/45553805-a660faa5-8bee-47a2-b3a9-fd94ef3c271f) | FHIR | POST | — |
| [QuestionnaireResponse](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/questionnaire-response/) | FHIR | GET, POST, PUT | 15 Desember 2024 |
| [RelatedPerson](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/related-person/) | FHIR | GET, PATCH, POST, PUT | 1 Desember 2026 |
| [RiskAssessment](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/risk-assessment/) | FHIR | POST | 15 Desember 2024 |
| [ServiceRequest](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/service-request/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Specimen](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/specimen/) | FHIR | GET, PATCH, POST, PUT | 15 Desember 2024 |
| [Substance](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/substance/) | FHIR | — | 15 Desember 2024 |
| [SupplyDelivery](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/supply-delivery/) | FHIR | POST | 14 November 2026 |
| [SupplyRequest](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/supply-request/) | FHIR | POST | 6 November 2026 |
| [Task](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/task/) | FHIR | GET, PATCH, POST, PUT | 1 Desember 2026 |
| [VisionPrescription](https://www.postman.com/satusehat/satusehat-public/collection/30206597-d6be2311-5fa1-44c9-b3ac-2effd8fe2b1d) | FHIR | POST | — |

## Verifikasi dan pembaruan

Untuk memeriksa parameter per modul, panggil `satusehat_list_endpoints` dengan `{"collection":"49","method":"GET","search":"/Task"}`. Pada `GET /Task`, koleksi Data Kelahiran memakai `identifier`. Tanpa filter koleksi, `observedQueryKeys` menggabungkan nama parameter dari semua koleksi untuk operasi tersebut.

Jalankan `npm ci` dan `npx playwright-core install chromium` sekali, atau arahkan `CHROME_PATH` ke Chromium lokal. Gunakan `npm run audit:upstream` untuk membandingkan metadata publik. Pemeriksaan mingguan di GitHub Actions hanya membaca sumber dan menandai perubahan atau kegagalan akses.

Gunakan `npm run audit:upstream -- --write` untuk memperbarui snapshot di branch kerja. Tinjau diff, sesuaikan spesifikasi, alur dan tes, lalu jalankan `npm run build && npm run catalog && npm run typecheck && npm test`. Perubahan snapshot tidak otomatis mengubah profil klinis atau memublikasikan paket.

Audit membaca nama koleksi, waktu revisi, method, path yang dinormalisasi, nama parameter dan judul field. Contoh respons, nilai parameter, token dan body tidak disimpan. Operasi yang sama dalam beberapa koleksi digabung. Kunci pada `observedQueryKeys` mengikuti sumber, termasuk kemungkinan salah ketik. Audit metadata tidak mendeteksi seluruh perubahan isi payload.

Contoh pada katalog bersifat sintetis. Fixture regresi memuat contoh Goal Postman yang disederhanakan dan empat contoh yang disusun dari fragmen field resmi dengan ID dan nilai sintetis. Validasi lokal memeriksa aturan terpilih. Uji ulang dengan profil modul di sandbox sebelum integrasi.
