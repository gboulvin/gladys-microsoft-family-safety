# Microsoft Family Safety

Windows and Xbox screen time of your children, read from Microsoft Family Safety (cloud).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Microsoft Family Safety** and click **Install**.
3. Wait for the container to start: the integration appears in the list.

## Configuration

Microsoft offers no official Family Safety API, so the integration signs in like the Family Safety mobile app, with an OAuth **refresh token** of the **parent** Microsoft account (the one that manages the family group at https://account.microsoft.com/family).

1. Sign in to the parent account through Microsoft's mobile-app sign-in page and keep the `code` of the redirect address.
2. Exchange it for a refresh token (the `pyfamilysafety` community library, used by the Home Assistant integration, documents the procedure).
3. Paste the token in the **Refresh token** field and save, then click **Test the connection**.

Microsoft renews the token at every read: the integration stores the new one in its private `/data` volume. If Microsoft refuses it (account password changed, token unused for a long time), generate a new one. Other settings: **Refresh interval** (60 s minimum) and **Low time threshold** (minutes left under which the "Screen time running low" trigger fires).

## Usage

Run a device scan in Gladys: one device per child appears, with two read-only features in minutes: **Screen time today** and **Screen time remaining today** (only when a daily limit is set). History is kept, so you can chart it.

## Scenes and dashboards

**Triggers**

- _Screen time limit reached_: a child used all of the daily allowance (variables: child name, minutes used).
- _Screen time running low_: less time left than the configured threshold (variable: minutes left).

Both fire once per transition and can be filtered by child. Nothing fires on the first read after a start.

**Actions**

- _Refresh screen time_: reads the cloud now (output: children found).
- _Get the screen time of a child_: outputs minutes used, minutes left (-1 without limit) and whether a limit is set.

**Widget** _Screen time_: used time of each child (green, orange when time is low, red when the limit is reached) and a refresh button.

## Limits

Read-only for now: the integration does not block devices nor change allowances. It relies on unofficial endpoints that Microsoft may change.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-microsoft-family-safety/issues).
