# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- First version of the Microsoft Family Safety integration, created from the Gladys JavaScript template.
- One device per child with today's screen time and the time left (minutes), read from the Microsoft cloud with a refresh token (cloud transport only, read-only).
- Scene triggers "Screen time limit reached" and "Screen time running low", scene actions "Refresh screen time" and "Get the screen time of a child", and a "Screen time" dashboard widget.
- "Test the connection" button, and manifest texts and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demo devices, the Open-Meteo example and their tests, scene entries and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-microsoft-family-safety/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-microsoft-family-safety/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-microsoft-family-safety/releases/tag/v1.1.0
