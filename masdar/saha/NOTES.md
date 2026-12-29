# ساحة التجربة (Arena test build) — working notes

User request (2026-12-06 23:10): read CS numeric values (done), then build ONE simple flat test map (no real maps yet).
Finish soldiers + combat + weapons first; maps later. Quality bar: pro FPS feel (CS2 / PUBG / CoD), smooth, lively, easy, exciting.
Reply in Arabic, singular, RTL-friendly lines, beginner-friendly steps. Never copy CS assets (only numbers). Existing game in /home/claude/src must stay untouched.
School context: no blood/gore.

## Data
- CS numbers: /home/claude/csref/cs_numbers.json (decoded from scripts/weapons.vdata_c with keyvalues3). Units: 1 unit = 0.0254 m.
  AK: dmg 36, cycle 0.1, speed 215, hs x4, armor 1.55, rangeMod .98, recoil mag 30 ang var 70, inacc stand .00641 crouch .00481 move .17506 fire .0078 jump .14076, recovery stand .368/.506 crouch .305/.42, reload 2.47s, deploy 1.0
  M4A4: dmg 33, cycle .09, speed 225, armor 1.4, rangeMod .97, recoil 23, inacc stand .0049 crouch .0041 move .13788 fire .007, recovery .339/.466, reload 3.07, deploy 1.13
  Deagle: dmg 53, cycle .225, speed 230, hs 3.9, armor 1.864, rangeMod .85, recoil 48.2 var 18, stand .0042 crouch .00218 move .0481 fire .07223 jump .04055, recovery .8112 (.45 crouch), reload 2.2
  Elite (dual): dmg 38, cycle .12, speed 240, armor 1.15, rangeMod .79, recoil 27, stand .007 crouch .00525 move .01785 fire .01116, recovery .525, reload 3.77, clip 30
  USP: dmg 35 cycle .17 clip 12; P250: dmg 38 cycle .15 clip 13; Glock dmg 30 cycle .15 clip 20
  HE: dmg 99, radius 350u (8.9 m), throw vel 750 u/s (19 m/s), speed 245
- Movement (standard public console defaults): accelerate 5.5, friction 5.2, stopspeed 80u, airaccelerate 12 (air wishspeed cap 30u), gravity 800u, jump impulse 301.99u, crouch speed x0.34, walk x0.52, hull 72u stand (eye 64), 54u crouch (eye 46).

## Assets
- Rigged characters (Mixamo skeleton, cm, 180 tall): /home/claude/models/rigged/{arab_man/Idle.fbx, soldiers/t_*.fbx, g/*.fbx}; SWAT = m/s.w.a.t._operator.glb (own Mixamo skeleton, bone names 'mixamorig:Hips_64'; hide rifle part_2_low)
- Skeletons differ: 65 / 57 / 41 / 33 bones (finger chains missing on some) -> animation applied by bone NAME; absolute local rotations are correct for Mixamo rigs (rest rotations encode bind pose). Hips position scaled by hip-height ratio.
- P1 (FBX has real UVs; textures from Tripo zips): arab_man(gutrah glb 2938…), t_desert, t_plaid, t_muscle, t_redcap, g_956b9a7c (businessman), g_dba81d94 (asian man), t_terror(d1)
- P2 (weight transfer / multi-material -> atlas): g_doctor, g_forest, g_police, g_robe, SWAT
- Animation packs: /home/claude/models/anims/{rifle,pistol}/*.fbx (rigged on T_TERROR)
- Weapons: ak-47.glb (65 parts; magazine = bm_magazine*, 5 meshes), m4_free.glb (mag_low, zatvor=bolt, kurok=trigger), kimber_1911.glb (body, grip, mag, bullet, slide), desert_eagle.glb (spec-gloss material; 14 parts Base.xxx), hand_grenade.glb
- User sounds: /home/claude/snd/clips/*.mp3 (see src/02_audio.js)
- Tools: /home/claude/pipe/run.js (headless three page harness), /home/claude/tools (gltf-transform, meshoptimizer, sharp)

## Design decisions (v1)
- New source tree /home/claude/arena (src/, assets/, build.py) -> /home/claude/out/ساحة_التجربة.html (single file)
- First person; bots = enemy soldiers using the user's characters; player picks 1 of 13 characters + loadout
- Keys: WASD, mouse, Shift walk, Ctrl crouch, Space jump, R reload, 1 rifle, 2 pistol, 4 grenade, right mouse = ADS (kept from old game)
- Custom animation sampler (no AnimationMixer), GLB + meshopt + webp, base64 embedded

## Progress log
- [x] CS numbers
- [ ] characters pipeline
- [ ] weapons pipeline
- [ ] animations pipeline
- [ ] engine


## Progress log — 2026-12-07 (first playable arena build)
- DONE: CS numbers; 13 characters (LOD bake); 5 weapons; 47 anim clips; arena engine; bots; HUD; menu; touch layout; death cam; end screens.
- First-person hands were rebuilt as a **grasp system** (pipe/fit/):
  - `handrig.py` (bind hand mesh from the police arm, FK, distance field of each weapon with optional slice-fill, palm seating, `finger_wrap` contact-maximising finger fit, `thumb_wrap` search, trigger-finger target).
  - `grasp.py <name>` fits one grasp from `grasps.json` and writes a preview png (ortho views + slices via `view.py`); `fit_all.py [names]` runs them 2 at a time; `export_hands.py` packs `assets/hands.bin` + `hands.json`
    (per side: shared index/uv/handness; per grasp: int16 positions in the wrist frame, int8 normals, wrist p/q relative to the weapon or the mag part). Hand scale 1.1, arm stub 22 cm past the elbow.
  - Grasps: R_ak, R_m4, R_deagle, R_kimber, R_grenade, R_ak_bolt, L_ak_guard, L_m4_guard, L_ak_mag, L_m4_mag, L_deagle_mag, L_m4_release.
  - JS `08b_hands.js`: CPU morph between two grasp shapes + slerp of the wrist transform; modes per hand (0 home, 1 mag, 2 bolt, 3 release, 4 off-screen) keyed in `VM[..].reload.lh/rh.mode`; sleeves (inflate forearm + cuff shade) when forearm/hand colours differ; tint from charmeta.
  - `hands.glb` is still embedded only for its skin texture/normal map.
- VM: hip poses moved closer (ak [0.085,-0.125,-0.33]); AK reload = left hand swaps the mag, right hand racks the bolt; deagle reload = gun pitched up, left hand pushes the mag from below; pistols are one-handed at idle (CS style); grenade upright (nadeQ), short flick throw.
- Movement: ground accel uses max(wish, 250u) like CS:GO so crouch reaches 0.34x. Measured: run 5.38 m/s (AK), walk 2.79, crouch 1.83, jump apex 1.36 m; AK spray 0.37..5.8 deg over 10 shots, recovers in ~1 s.
- Difficulty (stationary player vs one bot at 18 m, 100 hp + 100 armor): easy 23-50 s, medium 5-12 s, hard 2-5.5 s.
- Tests (build/): s_vm.js (lab: VMSHOTS, VMSTATE incl. reload:t / throw:t, VMCAM fp|left|right|top|back, VMSET {"char":..}), s_bots.js, s_combat.js, s_death.js, s_touch.js, s_mech.js, s_ttk.js, s_restart.js, s_final.js.
- NOT done / next (ask the user first): maps, team distinction, quiz boards in the new build, merging into the original game, sharper per-weapon polish (M4 bolt-catch slap timing, charging-handle part for the AK, left hand for grenade pin), extra Mixamo clips (hit reaction, reload for bots).


## 2026-12-07 (later) — v2 after the user's rejection of the CS-style build
User: "I fire and it doesn't hit the enemy" -> wants physics, aiming and hit rules, controls and EVERYTHING like the first game (/home/claude/src),
keeping from the arena build ONLY: weapon look, characters, arena, main screen; and the first game's map kept under a new menu tab «خرائط».
Measured the complaint (1 s of held AK fire, bot frozen): v1 hit rate still/moving at 20 m = 31% / 10%; v2 = 100% / 97%.
- v1 sources kept in arena/src_v1 and /home/claude/out/arena_v1.html.
- 00_config.js: old CFG, old WEAPONS table verbatim (+model), DIFFS = old plane attack numbers per soldier (hp = old boardHP 2/3/3; bots 2/3/4; intervals for medium/hard lengthened so TOTAL incoming fire equals the first game), MAPS, CFG.aimAssist 2.2 deg.
- 07_player.js, 10_projectiles.js: old files verbatim. 11_touch/02_audio/06_effects were already verbatim.
- 08_weapons.js: old equip/reload/update/tryFire/shoot (spread formula, fireSpread, recoil kick), old sway/bob/kick/draw numbers, old grenade (auto-target arc, one grenade) adapted to soldiers; new GLB view models + hands + reload choreography kept (time-scaled to the old reload durations via reload.dur).
- 09_bots.js: soldiers behave like the old planes: hold position, relocate every D.relocate s, bursts of visible projectiles (Projectiles.fireAtPlayer). Hit = direct shape hit OR aim-assist margin (0.3 m + dist*tan(2.2 deg)), blocked by walls. Bots.aimInfo() -> enemy name under the crosshair; HUD arrows to off-screen enemies (old plane arrows).
- 04_world.js: old map file with buildWorld->buildTown, + buildArena, Maps.use(key) (each map built once into its own group; WORLD swapped), Nav (walkable grid flood-filled from the spawn; pick/push/ground) used by bots on both maps.
- 12_main.js: old flow (old death: camera falls; no death cam), shootRay(o,d,dmg), explode, onKill; menu tabs chars/maps (#mapList, .tabbtn, .mbtn), selectMap/applyMap.
- Tests: build/s2_smoke.js, s2_hits.js (hit-rate matrix), s1_hits.js (same on v1), s2_mech.js, s2_maps.js, s2_nade.js, s2_touch.js, s2_all.js, s2_play.js (casual-player bot: wins 10 kills in ~30 s at 94% accuracy on all levels -> game is now easy; raise difficulty only if the user asks), s2_final.js.
- Menu on the old map: WORLD.menuSpot for town = (0, 3.2) (wall behind the camera at z=13; menuDist up to 9) so the character is framed exactly like on the arena; no special camera clamp any more.
- Test hook: window.__game.worldRaycast added (test mode only).
- Extra tests: s2_named.js (fire only while the enemy name shows under the crosshair), s2_why.js (classifies every missed bullet, 30 kills: arena 95% - all misses are running spread; old map 91% - a third spread, two thirds walls/crates), s2_real.js (REAL mouse/keyboard events in real time at ~14 fps: hold left mouse -> 3 hits/kill, W walks, mouse turns, 2/R/4 work, grenade kills, Ctrl, Space), s2_menu.js, s2_probe.js.
- Verified byte-identical to the first game: 01_util, 02_audio, 03_textures, 06_effects, 07_player, 10_projectiles, 11_touch; in 08_weapons: update() and tryFire() identical, spread formula identical, WEAPONS numbers identical (only `model` + he.radius added).
- First game's boards were 5.6 x 2.8 m at ~27-38 m (half-width ~5 deg, half-height ~2.7 deg). Soldier + aim-assist margin at 20 m = half-width ~3.1 deg, half-height ~4.6 deg: about the same apparent area.
- Delivered as: ساحة_التجربة_2.html, صور_ساحة_التجربة_2.jpg, نسخة_احتياطية_ملفات_العمل_2.zip (v1 files kept beside them). Nothing published; original game untouched.
- NOT done / to ask first: hands-on play and listening to sounds (only automated tests), quiz boards inside the new combat, own maps, team distinction, merging into the original game. A handover doc in the project files was NOT written (the write was blocked; needs the user's explicit yes).
