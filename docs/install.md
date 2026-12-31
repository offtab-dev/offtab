# Install Offtab

Download the file for your system from the
[latest release](https://github.com/offtab-dev/offtab/releases/latest). To make the packages yourself,
see [Contributing](../CONTRIBUTING.md#make-an-installer).

There's nothing else to install. Offtab comes with its own Node, and uses yours if you have a
[recent one](backends.md#which-node-runs-it).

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

Offtab needs macOS 13 (Ventura) or later.

| File ends with | For                                   |
| -------------- | ------------------------------------- |
| `arm64.dmg`    | Apple silicon, such as an M1 or later |
| `x64.dmg`      | Intel                                 |

To see which you have, open the Apple menu and choose **About This Mac**. Open the file, then drag
Offtab to Applications.

Offtab isn't signed yet, so macOS blocks it the first time. Open it once, then go to **System
Settings**, **Privacy & Security** and choose **Open Anyway**.

## Windows

Offtab needs Windows 10 or later. Download the file that ends with `setup.exe`.

Offtab isn't signed yet, so Windows may show a warning. Choose **More info**, then **Run anyway**.

## Updates

Offtab looks for a new version on GitHub when it starts, and every 4 hours. It downloads it in the
background, then shows **Restart to update**. Your apps stop while it installs. Quitting never installs
an update.

- **`.deb` and `.rpm`:** Linux asks for your password.
- **AppImage:** the file gets the new version's name, so a shortcut to the old file stops working. If
  Offtab can't change the file's folder, it shows **Download update** instead.
- **macOS:** Offtab can't update itself until it's signed. **Download update** opens the new version's
  page. Replace Offtab in Applications, then choose **Open Anyway** again if macOS blocks it.

**Settings**, **About** shows your version, and can check for a new one.
