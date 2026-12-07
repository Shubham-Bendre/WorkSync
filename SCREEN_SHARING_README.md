# WorkSync Screen Sharing Update

This update adds browser-based screen sharing to the existing WebRTC mesh meeting page.

## Usage
1. Start the Django backend and Vite frontend as usual.
2. Join a meeting using a supported desktop browser over HTTPS (or localhost).
3. Select **Share screen** in the meeting controls.
4. Choose a screen, window, or browser tab in the browser picker.
5. Select **Stop sharing** or use the browser's built-in stop-sharing control.

The camera track is restored when sharing stops. New participants joining while a screen is being shared receive the active screen track.

## Notes
- Screen capture requires a secure context (HTTPS or localhost) and browser permission.
- Browser support and available capture choices vary by browser and operating system.
- This implementation shares screen video only; it does not capture system audio.
- The existing peer-to-peer mesh architecture is unchanged. Each participant receives a separate peer connection, so this remains intended for small meetings.
- TURN is not configured by this change. Some restrictive networks may still prevent WebRTC media connections.
- The frontend build could not be run in this environment because project npm dependencies are not installed here. Run `npm install` (if needed) and `npm run build` in the frontend directory on your development machine before testing.
