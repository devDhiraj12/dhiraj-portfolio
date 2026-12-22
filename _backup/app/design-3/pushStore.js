// Shared, mutable state between the DOM (scroll) and the 3D robot.
// Written every frame by PushController, read every frame by the robot.
export const pushStore = {
  side: 1, // 1 = scrolling down: robot presses the page up, -1 = scrolling up: robot pulls it down
  amount: 0, // 0..1 how hard the robot is pushing right now
  contact: 0, // 0..1 robot hands on the content (not mid-run)
  section: "top",
  pointerX: 0, // -1..1
  pointerY: 0,
  pulse: 0, // -0.5..0.5 rhythm of the robot's strokes, nudges the page
  kickAt: 0, // time of the last hard shove
  nodAt: 0, // time the cursor last landed on a contact button
};
