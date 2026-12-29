# Fuel for iPhone and iPad

The pages come from the web app on Vercel, so both always show the same data and a change there needs no new install.
Swift adds the rest: the Liquid Glass tab bar, haptics, and calories, protein and water go into Apple Health, today's numbers show on the Lock Screen and in the Dynamic Island, and there are optional water reminders.

## Install with Xcode (everything works, lasts 7 days with a free Apple Account)
1. Open `ios/Fuel.xcodeproj` in Xcode 26 or newer. Add your Apple Account under Xcode > Settings > Accounts.
2. Click the blue Fuel project, then **Signing & Capabilities**. Pick your team for both **Fuel** and **FuelLive**.
3. Connect the iPhone, turn on Settings > Privacy & Security > Developer Mode, choose the iPhone at the top and press ▶.
4. The first time: Settings > General > VPN & Device Management > trust your account.

When it stops opening after 7 days, press ▶ again. Don't delete the app first, so what's on the phone stays.

## Install with SideStore (no weekly cable, no Apple Health)
GitHub > Actions > iPhone app > newest run > **Fuel-ios** has `Fuel.ipa`. SideStore doesn't pass on the Health permission, so that one feature stays off.

## Code
- `App/` the app, `Live/` the Lock Screen and Dynamic Island, `Shared/` what both use, `Config/` permissions
- Pages talk to it with `window.NativeApp.post(...)`, which only exists inside this app
- Launch with `-sample YES` in a debug build to see the Live Activity with sample numbers
