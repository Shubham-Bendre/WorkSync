# WorkSync UI refinement

## Meeting gallery
- Participant tiles now use a fixed 16:9 aspect ratio and a centered responsive grid.
- Tiles keep their proportions as participant count changes; they wrap into additional rows rather than becoming tall/narrow.
- When a participant starts presenting, the presenter is moved into a large stage and everyone else remains in a smaller filmstrip.
- The shared presentation uses `object-fit: contain` so screen content is not cropped.

## Resources
- Add/Edit Resource now opens a dedicated full-page editor instead of a floating modal.
- The editor has grouped fields, project/task selection, and a clear save/cancel footer.

## Project connection and sharing
- Connect & Share now uses a dedicated workspace page rather than a floating modal.
- Existing selective sharing actions and API calls are preserved.

## Notes
- No database models, API routes, or permission logic were changed in this UI refinement.
- WebRTC signaling and peer-to-peer media transport remain as they were in the supplied project.
- Please run the frontend build and test multi-device calls locally before presenting.
