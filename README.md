# R3x Mobile

Live engine data for the Nissan Skyline R32 / R33 / R34 on your Android phone – no Raspberry Pi needed.
The mobile edition of **R3x OS** by [M-Industries](https://mindustries.org).

R3x Mobile is **read-only**: it never writes to the engine control unit (ECU).

## Features
- **MFD**: boost, oil and water temperature gauges, RPM bar with shift light, speed, throttle, battery, max values, warning limits
- **Navigation**: OpenStreetMap with destination search and phone GPS, split view with MFD or music
- **Media**: music stored on your phone
- **Setup wizard**: language → vehicle → pair Bluetooth adapter → connection test → throttle calibration → units → look
- Portrait and landscape, 6 designs, 6 fonts, 5 languages (EN / DE / ES / EL / JA)
- **Demo mode** without a car

## Supported vehicles and adapters
| | |
|---|---|
| ECUs | Nissan Consult I: R32 / R33 / R34 stock, Nistune, e-manage / F-CON iS |
| R3x OS (Raspberry Pi) only | Link G4 / G4+ / G4X, Haltech Elite / Nexus, Apexi Power FC |
| Adapter | Bluetooth Consult adapter with serial profile (SPP), e.g. HC-05 based, PIN usually 1234 |
| Phone | Android 7 or newer |

## Download
Releases are published by M-Industries only. Install the APK from the official release page and allow "Install unknown apps" when asked.

## Quality and testing
- **Protocol tests**: every build runs automated tests of the Consult protocol – register conversion, throttle calibration, handshake with a simulated ECU, and error cases (ECU silent, wrong echo, connection loss and reconnect). A build with a failing test is not published.
- **Shared protocol logic** with R3x OS: simulation test suite (130/130 test cases passed for release 3.22), hardware-in-the-loop test protocol for a real ECU, and a continuous endurance run on a Raspberry Pi since release 3.1.
- **Signed releases**: all release builds are signed with the M-Industries key.

## Changelog
### 4.0 beta
- First release based on the R3x OS user interface (MFD, navigation, media, settings, setup wizard)
- Consult over Bluetooth needed (SPP) with pairing by PIN, demo mode
- Portrait and landscape layouts
- App icon and name "R3x Mobile"
- Automated protocol tests in the build

## Project structure
| Path | Content |
|---|---|
| `src/App.tsx`, `src/Setup.tsx` | User interface (shared with R3x OS; app differences behind the `APP` switch in `src/platform.ts`) |
| `src/mobile/backend.ts` | Data layer on the phone: vehicle profiles, settings, GPS, destination search |
| `src/mobile/consult.ts` | Consult protocol |
| `src/mobile/*.test.ts` | Automated protocol tests |
| `src/mobile/bt.ts` | Bluetooth serial: native plugin on the phone, simulated adapter in the browser and in tests |
| `android/…/BluetoothSerialPlugin.java` | Android plugin: discovery, pairing with PIN, RFCOMM/SPP, keep screen on |
| `.github/workflows/android.yml` | Build, tests, signing, releases |

## Build (M-Industries internal)
- Browser preview with simulated adapter: `npm install && npm run dev` (choose "HC-05 (Simulator)", PIN 1234)
- Type check and tests: `npm run check`
- APK: pushed to GitHub, the workflow "Android APK" builds, tests and signs it; a new tag creates a release with the APK.

## License
Proprietary freeware – © 2026 M-Industries LLC. Free to use; copying, modifying and redistributing are not permitted. See [LICENSE](LICENSE).
Third-party components are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
