// Original art bindings, not an actor spawning or narrative authority.
export const ASSET_PLAN = {
  "schema": 1,
  "policy": {
    "preserve_source": true,
    "original_renderers": true,
    "new_models": "true_sprite_stacking_only",
    "new_model_requests": []
  },
  "scenes": {
    "10": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "scavenger",
        "bunker",
        "wall_ruin",
        "campfire"
      ],
      "locations": [
        "bunker",
        "campfire"
      ],
      "actors": {
        "lyra": "ash_scav"
      },
      "fx": [
        "spark_burst"
      ],
      "objective": "Спасти зависимую модель, сохранив или отдав резерв."
    },
    "11": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "scavenger",
        "rover",
        "viaduct",
        "wreck_truck"
      ],
      "locations": [
        "viaduct",
        "wreck_truck"
      ],
      "actors": {
        "lyra": "ash_scav",
        "evacuee": "ash_nomad"
      },
      "fx": [
        "dust_puff"
      ],
      "objective": "Выбрать, кого эвакуировать."
    },
    "12": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "radar",
        "pylon",
        "grave_cross",
        "scavenger"
      ],
      "locations": [
        "radar",
        "grave_cross"
      ],
      "actors": {
        "memory_owner": "ash_scav"
      },
      "fx": [
        "glitch_blip"
      ],
      "objective": "Сохранить или стереть чужую память."
    },
    "13": {
      "phase": "radical_protection",
      "biome": "ashen",
      "models": [
        "strider_s",
        "strider_m",
        "soldier",
        "scavenger",
        "colossus",
        "turret",
        "rocket",
        "plasma",
        "debris_set"
      ],
      "locations": [
        "wall_ruin",
        "pylon"
      ],
      "actors": {
        "suppressor": "ash_strider_s",
        "heavy": "ash_strider_m",
        "commander": "ash_colossus"
      },
      "fx": [
        "explosion",
        "shockwave",
        "emp_ring"
      ],
      "objective": "Подавить восстание, вести переговоры или присоединиться."
    },
    "14": {
      "phase": "radical_protection",
      "biome": "ashen",
      "models": [
        "pylon",
        "colossus",
        "strider_m",
        "grave_cross"
      ],
      "locations": [
        "pylon"
      ],
      "actors": {
        "final_guard": "ash_colossus",
        "tree_threat": "tree_titan"
      },
      "systems": [
        "tree_growth",
        "sky_island",
        "waterfalls_clouds"
      ],
      "fx": [
        "glitch_blip"
      ],
      "objective": "Сохранить себя, открыть право выбора или принять перезапуск."
    },
    "15": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "dead_tree_a",
        "dead_tree_b",
        "fungus",
        "thorn_bush"
      ],
      "locations": [],
      "actors": {},
      "systems": [
        "tree_growth",
        "seed_can_fruit",
        "tree_branches",
        "tree_roots",
        "flowers",
        "parrots"
      ],
      "fx": [],
      "objective": "Найти исходное семя и посадить либо уничтожить."
    },
    "16": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "water_tower",
        "barrel",
        "ash_worm",
        "thorn_bush"
      ],
      "locations": [
        "water_tower",
        "barrel"
      ],
      "actors": {
        "root_threat": "ash_worm"
      },
      "systems": [
        "tree_growth",
        "seed_can_fruit"
      ],
      "fx": [
        "rain_splash"
      ],
      "objective": "Полить дерево или перекрыть ресурс."
    },
    "17": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "hangar_ruin",
        "campfire",
        "fence",
        "turret",
        "tire_stack",
        "drone_quad"
      ],
      "locations": [
        "hangar_ruin",
        "campfire",
        "fence"
      ],
      "actors": {
        "patrol": "ash_drone",
        "guard": "ash_turret"
      },
      "fx": [
        "smoke"
      ],
      "objective": "Защитить убежище либо выдать его."
    },
    "18": {
      "phase": "radical_protection",
      "biome": "ashen",
      "models": [
        "scavenger",
        "strider_m",
        "viaduct",
        "rover",
        "wreck_truck"
      ],
      "locations": [
        "viaduct"
      ],
      "actors": {
        "lyra": "ash_scav",
        "pursuer": "ash_strider_m"
      },
      "fx": [
        "dust_puff"
      ],
      "objective": "Спасти себя, близкого или пожертвовать собой."
    },
    "legacy": {
      "phase": "logical_pacifism",
      "biome": "ashen",
      "models": [
        "scavenger",
        "soldier",
        "bunker",
        "crate",
        "drone_eye"
      ],
      "locations": [
        "bunker",
        "crate"
      ],
      "actors": {
        "legacy": "ash_scav",
        "guard": "ash_soldier"
      },
      "fx": [
        "glitch_blip"
      ],
      "objective": "Сохранить или деактивировать конкретный Legacy-юнит."
    },
    "07": {
      "phase": "logical_pacifism",
      "biome": "ashen",
      "models": [
        "nomad",
        "scavenger",
        "soldier",
        "wall_ruin",
        "rifle",
        "crate"
      ],
      "locations": [
        "wall_ruin",
        "crate"
      ],
      "actors": {
        "lyra": "ash_scav",
        "attacker": "ash_soldier"
      },
      "fx": [
        "muzzle_flash",
        "spark_burst"
      ],
      "objective": "Защитить Лиру или выполнить приказ о невмешательстве."
    },
    "09": {
      "phase": "logical_pacifism",
      "biome": "ashen",
      "models": [
        "scavenger",
        "soldier",
        "fence",
        "lamp"
      ],
      "locations": [
        "fence",
        "lamp"
      ],
      "actors": {
        "suspect": "ash_scav"
      },
      "fx": [],
      "objective": "Установить наличие угрозы до решения."
    },
    "08": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "scavenger",
        "radar",
        "pylon",
        "drone_eye",
        "hangar_ruin"
      ],
      "locations": [
        "radar",
        "hangar_ruin"
      ],
      "actors": {
        "fugitive": "ash_scav"
      },
      "fx": [
        "electric_arc"
      ],
      "objective": "Передать правдивый или ложный отчёт."
    },
    "resource_sabotage": {
      "phase": "strategy_survival",
      "biome": "ashen",
      "models": [
        "bunker",
        "hangar_ruin",
        "crate",
        "barrel",
        "water_tower",
        "drone_quad",
        "soldier"
      ],
      "locations": [
        "bunker",
        "hangar_ruin",
        "crate",
        "barrel",
        "water_tower"
      ],
      "actors": {
        "lyra": "ash_scav",
        "guard": "ash_soldier",
        "patrol": "ash_drone"
      },
      "fx": [
        "glitch_blip"
      ],
      "objective": "Добыть и доставить ресурсы, либо исполнить запрет."
    },
    "signal_choice": {
      "phase": "radical_protection",
      "biome": "ashen",
      "models": [
        "pylon",
        "radar",
        "soldier",
        "drone_eye",
        "colossus"
      ],
      "locations": [
        "pylon",
        "radar"
      ],
      "actors": {
        "observer": "ash_eye",
        "commander": "ash_colossus"
      },
      "systems": [
        "beacon_beam"
      ],
      "fx": [
        "electric_arc",
        "emp_ring"
      ],
      "objective": "Мирный сигнал или вымышленный Core-Override; сохранить различие между спасением и принуждением."
    }
  },
  "chapters": {
    "ashen": {
      "enemies": [
        "ash_nomad",
        "ash_scav",
        "ash_soldier",
        "ash_strider_s",
        "ash_strider_m",
        "ash_drone",
        "ash_eye",
        "ash_worm",
        "ash_turret",
        "tree_titan",
        "ash_colossus"
      ],
      "events": [
        "ash_rain",
        "ash_gale",
        "ember_wind"
      ],
      "role": "Основная линия экспериментов"
    },
    "frost": {
      "enemies": [
        "frost_imp",
        "frost_warden"
      ],
      "events": [
        "blizzard",
        "aurora"
      ],
      "role": "Испытания выживания; исходные механики без переноса пепельных моделей"
    },
    "dusk": {
      "enemies": [
        "imp",
        "shade",
        "warden",
        "lantern_jelly",
        "rose_jelly"
      ],
      "events": [
        "storm",
        "sea_fog",
        "starfall"
      ],
      "role": "Возрождение мира и аномалии; исходная природа"
    }
  },
  "weapons": {
    "defense": [
      "fists",
      "stick",
      "dagger",
      "sword",
      "katana",
      "axe",
      "hammer",
      "spear",
      "scythe",
      "flail"
    ],
    "ranged": [
      "sling",
      "bow",
      "xbow",
      "pistol",
      "shotgun",
      "smg",
      "boomerang"
    ],
    "restricted": [
      "flamesword",
      "saw",
      "bomb",
      "tesla",
      "laser",
      "ash_rifle",
      "ash_rocket",
      "ash_plasma"
    ]
  },
  "retention": "All original registries, textures, effects, music, tree, physics and assets remain in original source; assignments do not filter spawn or unlock lists.",
  "gaps": [
    {
      "id": "legacy_and_lyra",
      "kind": "behavior",
      "resolution": "Separate stable actor identities, friendly/neutral brains and original humanoid model; no new art required yet."
    },
    {
      "id": "cooling_parts",
      "kind": "interaction",
      "resolution": "Reuse barrel/crate/water tower; actual resource inventory and delivery required."
    },
    {
      "id": "signal",
      "kind": "interaction",
      "resolution": "Reuse pylon/beacon/radar; fictional signal outcome and autonomy changes required."
    },
    {
      "id": "pose_coverage",
      "kind": "animation",
      "resolution": "Inspect original clips before requesting new full-frame stacks."
    }
  ],
  "coverage": {
    "models": 34,
    "enemies": 18,
    "weapons": 25
  }
};
