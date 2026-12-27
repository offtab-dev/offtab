# Install Offtab

There's no release to download yet. To make the packages yourself, see
[Contributing](../CONTRIBUTING.md#make-an-installer).

## Linux

| Package     | For                                                             |
| ----------- | --------------------------------------------------------------- |
| `.deb`      | Ubuntu, Debian, Linux Mint and others based on them             |
| `.rpm`      | Fedora and others based on it                                   |
| `.AppImage` | Other systems. Allow the file to run as a program, then open it |

```sh
sudo apt install ./Offtab-*.deb
sudo dnf install ./Offtab-*.rpm
```

### If the AppImage doesn't start

Offtab needs Chromium's sandbox, which keeps web pages away from the rest of your computer. Ubuntu
23.10 and later block it, except for programs with permission. The `.deb` sets that up for you. An
AppImage can't, so Offtab says it can't start safely.

Use the `.deb` if you can. Otherwise, put this in `/etc/apparmor.d/offtab-appimage`:

```
abi <abi/4.0>,
include <tunables/global>

profile offtab-appimage /**/Offtab-*.AppImage flags=(unconfined) {
  userns,
}
```

Then load it, and open the AppImage again:

```sh
sudo apparmor_parser -r /etc/apparmor.d/offtab-appimage
```

Don't start Offtab with `--no-sandbox`. It won't open.

## macOS

Offtab isn't signed yet, so macOS blocks it the first time. Open it once, then go to **System
Settings**, **Privacy & Security** and choose **Open Anyway**.

## Windows

Offtab isn't signed yet, so Windows may show a warning. Choose **More info**, then **Run anyway**.
