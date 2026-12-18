
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const scene = $("scene");
  const battle = $("battle");
  const ctx = scene?.getContext("2d");
  const bctx = battle?.getContext("2d");

  if (!scene || !battle || !ctx || !bctx) {
    console.error("JSF Kickers: canvas not found");
    return;
  }

  let screen = "menu";
  let coins = Number(localStorage.getItem("jsf_coins") || 0);
  let level = Number(localStorage.getItem("jsf_level") || 1);
  let hp = 100;
  let armor = 0;
  let energy = 100;
  let kills = 0;
  let paused = false;
  let attacking = false;
  let enemies = [];
  let keys = {};
  let joy = { x: 0, y: 0 };
  let hero = { x: 400, y: 260, size: 18, speed: 3 };

  const save = () => {
    localStorage.setItem("jsf_coins", coins);
    localStorage.setItem("jsf_level", level);
  };

  function show(id) {
    ["menu", "hub", "dungeon"].forEach(name => {
      const el = $(name);
      if (el) el.style.display = name === id ? "flex" : "none";
    });
    screen = id;
  }

  function stats() {
    if ($("hp")) $("hp").textContent = hp;
    if ($("armor")) $("armor").textContent = armor;
    if ($("energy")) $("energy").textContent = energy;
    if ($("coins")) $("coins").textContent = coins;
  }

  function resize() {
    [scene, battle].forEach(canvas => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    });
  }

  function rect(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function text(c, str, x, y, size = 18, color = "white") {
    c.fillStyle = color;
    c.font = `bold ${size}px Arial`;
    c.fillText(str, x, y);
  }

  function heroDraw(c) {
    c.fillStyle = "#252b3b";
    c.beginPath();
    c.arc(hero.x, hero.y + 7, 17, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = "#e7bd91";
    c.beginPath();
    c.arc(hero.x, hero.y - 12, 12, 0, Math.PI * 2);
    c.fill();

    rect(c, "#e5e7eb", hero.x - 12, hero.y - 2, 24, 22);
    rect(c, "#334155", hero.x - 10, hero.y + 8, 8, 14);
    rect(c, "#334155", hero.x + 2, hero.y + 8, 8, 14);
  }

  function drawRoom() {
    const w = scene.width, h = scene.height;
    rect(ctx, "#292d36", 0, 0, w, h);
    rect(ctx, "#65503e", 20, 20, w - 40, h - 40);
    rect(ctx, "#80654a", 35, 35, w - 70, h - 70);

    for (let x = 50; x < w - 40; x += 65) {
      rect(ctx, "#745b43", x, 45, 2, h - 90);
    }

    rect(ctx, "#49382d", w / 2 - 45, 40, 90, 45);
    text(ctx, "JSF KICKERS", w / 2 - 58, 68, 15, "#f5d28c");

    rect(ctx, "#594333", 65, 85, 100, 48);
    rect(ctx, "#b48a56", 72, 92, 86, 34);
    text(ctx, "NPC", 95, 113, 12);

    rect(ctx, "#4b382d", w - 145, 90, 80, 55);
    rect(ctx, "#b8894c", w - 135, 100, 60, 35);
    text(ctx, "CHEST", w - 130, 123, 11);

    rect(ctx, "#3e5e45", w / 2 - 35, h - 95, 70, 50);
    text(ctx, "ПОРТАЛ", w / 2 - 30, h - 65, 12);

    heroDraw(ctx);
  }

  function startDungeon() {
    screen = "dungeon";
    show("dungeon");
    hp = 100;
    enemies = [];
    kills = 0;
    hero.x = battle.width / 2;
    hero.y = battle.height / 2;

    for (let i = 0; i < 5 + level * 2; i++) {
      enemies.push({
        x: 40 + Math.random() * (battle.width - 80),
        y: 40 + Math.random() * (battle.height - 80),
        hp: 2 + level,
        speed: 0.5 + Math.random() * 0.5
      });
    }
    stats();
  }

  function drawDungeon() {
    const w = battle.width, h = battle.height;
    rect(bctx, "#24252e", 0, 0, w, h);

    for (let x = 0; x < w; x += 50) {
      rect(bctx, "#30313b", x, 0, 2, h);
    }
    for (let y = 0; y < h; y += 50) {
      rect(bctx, "#30313b", 0, y, w, 2);
    }

    enemies.forEach(e => {
      bctx.fillStyle = "#b83c45";
      bctx.beginPath();
      bctx.arc(e.x, e.y, 15, 0, Math.PI * 2);
      bctx.fill();
      rect(bctx, "#fff", e.x - 10, e.y - 22, 20, 4);
      rect(bctx, "#51d16c", e.x - 10, e.y - 22, Math.max(0, 20 * e.hp / (2 + level)), 4);
    });

    heroDraw(bctx);
    text(bctx, "ЭТАЖ " + level, 18, 30, 18);
    text(bctx, "УБИЙСТВ: " + kills, 18, 55, 14);
  }

  function update() {
    if (screen !== "dungeon" || paused) return;

    let dx = joy.x, dy = joy.y;
    if (keys.ArrowLeft || keys.a) dx -= 1;
    if (keys.ArrowRight || keys.d) dx += 1;
    if (keys.ArrowUp || keys.w) dy -= 1;
    if (keys.ArrowDown || keys.s) dy += 1;

    const length = Math.hypot(dx, dy) || 1;
    hero.x += dx / length * hero.speed;
    hero.y += dy / length * hero.speed;

    hero.x = Math.max(20, Math.min(battle.width - 20, hero.x));
    hero.y = Math.max(20, Math.min(battle.height - 20, hero.y));

    enemies.forEach(e => {
      const ex = hero.x - e.x;
      const ey = hero.y - e.y;
      const dist = Math.hypot(ex, ey) || 1;

      if (dist > 25) {
        e.x += ex / dist * e.speed;
        e.y += ey / dist * e.speed;
      } else if (Math.random() < 0.015) {
        hp -= 5;
        stats();
      }
    });

    if (attacking) {
      enemies = enemies.filter(e => {
        if (Math.hypot(hero.x - e.x, hero.y - e.y) < 65) {
          e.hp--;
          if (e.hp <= 0) {
            coins += 5;
            kills++;
            save();
            stats();
            return false;
          }
        }
        return true;
      });
      attacking = false;
    }

    if (hp <= 0) {
      hp = 0;
      paused = true;
      if ($("hint")) $("hint").textContent = "Ты проиграл! Вернись в лобби.";
      stats();
    }

    if (enemies.length === 0) {
      paused = true;
      if ($("hint")) $("hint").textContent = "Этаж пройден! Нажми продолжить.";
    }
  }

  function loop() {
    resize();
    if (screen === "hub") drawRoom();
    if (screen === "dungeon") {
      update();
      drawDungeon();
    }
    requestAnimationFrame(loop);
  }

  function bind(id, fn) {
    const el = $(id);
    if (el) el.addEventListener("click", fn);
  }

  bind("startMenu", () => show("hub"));
  bind("tapStart", () => show("hub"));
  bind("pauseBtn", () => {
    paused = true;
    if ($("pauseOverlay")) $("pauseOverlay").style.display = "flex";
  });
  bind("resume", () => {
    paused = false;
    if ($("pauseOverlay")) $("pauseOverlay").style.display = "none";
  });
  bind("backMenu", () => {
    paused = false;
    show("menu");
  });
  bind("leaveDungeon", () => {
    paused = false;
    show("hub");
  });
  bind("fire", () => attacking = true);
  bind("dash", () => {
    if (energy >= 20) {
      energy -= 20;
      hero.x += joy.x * 65;
      hero.y += joy.y * 65;
      stats();
    }
  });
  bind("continueBattle", () => {
    if (hp <= 0) {
      hp = 100;
      level = 1;
      save();
      show("hub");
    } else {
      level++;
      save();
      startDungeon();
    }
    paused = false;
    stats();
  });
  bind("finishBattle", () => show("hub"));

  // Клавиатура
  window.addEventListener("keydown", e => {
    keys[e.key] = true;
    if (e.key === " " && screen === "dungeon") attacking = true;
  });
  window.addEventListener("keyup", e => keys[e.key] = false);

  // Виртуальный джойстик
  const stick = $("stick");
  const knob = $("knob");
  if (stick) {
    const move = e => {
      const r = stick.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      let x = p.clientX - (r.left + r.width / 2);
      let y = p.clientY - (r.top + r.height / 2);
      const max = r.width / 2;
      const len = Math.hypot(x, y) || 1;
      if (len > max) {
        x = x / len * max;
        y = y / len * max;
      }
      joy.x = x / max;
      joy.y = y / max;
      if (knob) knob.style.transform = `translate(${x}px, ${y}px)`;
    };
    const stop = () => {
      joy.x = 0;
      joy.y = 0;
      if (knob) knob.style.transform = "translate(0,0)";
    };
    stick.addEventListener("touchstart", e => {
      e.preventDefault();
      move(e);
    }, { passive: false });
    stick.addEventListener("touchmove", e => {
      e.preventDefault();
      move(e);
    }, { passive: false });
    stick.addEventListener("touchend", stop);
    stick.addEventListener("mousedown", move);
    window.addEventListener("mouseup", stop);
    window.addEventListener("mousemove", e => {
      if (e.buttons) move(e);
    });
  }

  // Вход в подземелье — тап по порталу
  scene.addEventListener("click", e => {
    if (screen !== "hub") return;
    const r = scene.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (Math.abs(x - scene.width / 2) < 65 && y > scene.height - 120) {
      startDungeon();
    }
  });

  stats();
  show("menu");
  loop();
})();
