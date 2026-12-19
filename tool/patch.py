#!/usr/bin/env python3
"""Patches generated platform folders (created by `flutter create`) for Neo Music.
Usage: python3 tool/patch.py <android|ios|macos>"""
import plistlib, re, sys

def patch_plist(path, fn):
    with open(path, 'rb') as f:
        d = plistlib.load(f)
    fn(d)
    with open(path, 'wb') as f:
        plistlib.dump(d, f)

def ats(d):
    # LockCachingAudioSource serves audio from a localhost proxy.
    d.setdefault('NSAppTransportSecurity', {})['NSAllowsLocalNetworking'] = True

p = sys.argv[1]
if p == 'android':
    f = 'android/app/src/main/AndroidManifest.xml'
    s = open(f, encoding='utf-8').read()
    if 'android.permission.INTERNET' not in s:
        s = s.replace('<application', '<uses-permission android:name="android.permission.INTERNET"/>\n    <application', 1)
    if 'usesCleartextTraffic' not in s:
        s = s.replace('<application', '<application android:usesCleartextTraffic="true"', 1)
    open(f, 'w', encoding='utf-8').write(s)
elif p == 'ios':
    def fn(d):
        ats(d)
        d['UIBackgroundModes'] = ['audio']
    patch_plist('ios/Runner/Info.plist', fn)
elif p == 'macos':
    patch_plist('macos/Runner/Info.plist', ats)
    for e in ('DebugProfile', 'Release'):
        patch_plist(f'macos/Runner/{e}.entitlements',
                    lambda d: d.update({'com.apple.security.network.client': True,
                                        'com.apple.security.network.server': True}))
