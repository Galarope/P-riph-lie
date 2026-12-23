/* Généré par tools/build-levels.js — ne pas éditer à la main */
window.LEVELS = [
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Lancement",
  "chapter": 1,
  "hint": "Glisse n’importe où pour tendre la fronde, relâche pour lancer. Rejoins le portail.",
  "start": {
   "x": 220,
   "y": 450
  },
  "goal": {
   "x": 1380,
   "y": 450
  },
  "bodies": [],
  "shards": [
   [
    565,
    453
   ],
   [
    850,
    455
   ],
   [
    1108,
    458
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.00873,
   "p": 0.64
  }
 },
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Courbure",
  "chapter": 1,
  "hint": "Les planètes courbent l’espace. Ramasse les trois éclats pour une trajectoire parfaite.",
  "start": {
   "x": 200,
   "y": 300
  },
  "goal": {
   "x": 1400,
   "y": 300
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 800,
    "y": 560,
    "r": 80,
    "hue": 190
   }
  ],
  "shards": [
   [
    541,
    233
   ],
   [
    855,
    216
   ],
   [
    1132,
    249
   ]
  ],
  "walls": [],
  "solution": {
   "a": 6.05193,
   "p": 0.7
  }
 },
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Contournement",
  "chapter": 1,
  "hint": "Le chemin le plus court n’est pas toujours une ligne droite.",
  "start": {
   "x": 220,
   "y": 450
  },
  "goal": {
   "x": 1380,
   "y": 450
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 800,
    "y": 450,
    "r": 110,
    "hue": 25,
    "ring": true
   }
  ],
  "shards": [
   [
    534,
    313
   ],
   [
    864,
    263
   ],
   [
    1148,
    341
   ]
  ],
  "walls": [],
  "solution": {
   "a": 5.8294,
   "p": 0.92
  }
 },
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Fronde",
  "chapter": 1,
  "hint": "Utilise la gravité pour faire demi-tour.",
  "start": {
   "x": 200,
   "y": 780
  },
  "goal": {
   "x": 260,
   "y": 150
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 240,
    "y": 470,
    "r": 70,
    "hue": 330
   },
   {
    "kind": "planet",
    "x": 950,
    "y": 450,
    "r": 95,
    "hue": 160
   }
  ],
  "shards": [
   [
    389,
    421
   ],
   [
    51,
    478
   ],
   [
    328,
    756
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.99484,
   "p": 0.18
  }
 },
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Binaire",
  "chapter": 1,
  "start": {
   "x": 200,
   "y": 720
  },
  "goal": {
   "x": 1400,
   "y": 180
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 650,
    "y": 300,
    "r": 75,
    "hue": 50
   },
   {
    "kind": "planet",
    "x": 980,
    "y": 620,
    "r": 75,
    "hue": 200
   }
  ],
  "shards": [
   [
    532,
    592
   ],
   [
    858,
    425
   ],
   [
    1140,
    281
   ]
  ],
  "walls": [],
  "solution": {
   "a": 5.93412,
   "p": 0.72
  }
 },
 {
  "preview": 1.5,
  "hue": 210,
  "name": "Constellation",
  "chapter": 1,
  "start": {
   "x": 150,
   "y": 150
  },
  "goal": {
   "x": 1450,
   "y": 750
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 500,
    "y": 360,
    "r": 52,
    "hue": 15
   },
   {
    "kind": "planet",
    "x": 820,
    "y": 190,
    "r": 46,
    "hue": 260
   },
   {
    "kind": "planet",
    "x": 820,
    "y": 630,
    "r": 62,
    "hue": 120,
    "ring": true
   },
   {
    "kind": "planet",
    "x": 1160,
    "y": 440,
    "r": 56,
    "hue": 190
   }
  ],
  "shards": [
   [
    547,
    265
   ],
   [
    871,
    441
   ],
   [
    1168,
    618
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.23998,
   "p": 0.98
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Horizon",
  "chapter": 2,
  "hint": "Un trou noir n’a pas de surface : frôle-le, mais ne franchis jamais l’horizon.",
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "blackhole",
    "x": 800,
    "y": 450,
    "r": 20
   }
  ],
  "shards": [
   [
    537,
    548
   ],
   [
    859,
    589
   ],
   [
    1144,
    530
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.29671,
   "p": 0.84
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Répulsion",
  "chapter": 2,
  "hint": "Les étoiles blanches repoussent tout ce qui les approche.",
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "repulsor",
    "x": 800,
    "y": 450,
    "r": 50
   },
   {
    "kind": "planet",
    "x": 800,
    "y": 130,
    "r": 50,
    "hue": 300
   }
  ],
  "shards": [
   [
    490,
    234
   ],
   [
    990,
    207
   ],
   [
    1148,
    414
   ]
  ],
  "walls": [],
  "solution": {
   "a": 5.81631,
   "p": 0.18
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Demi-tour",
  "chapter": 2,
  "start": {
   "x": 260,
   "y": 700
  },
  "goal": {
   "x": 260,
   "y": 200
  },
  "bodies": [
   {
    "kind": "repulsor",
    "x": 420,
    "y": 450,
    "r": 40
   },
   {
    "kind": "blackhole",
    "x": 1000,
    "y": 450,
    "r": 22
   }
  ],
  "shards": [
   [
    285,
    550
   ],
   [
    295,
    436
   ],
   [
    285,
    324
   ]
  ],
  "walls": [],
  "solution": {
   "a": 4.88256,
   "p": 0.6
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Lentille",
  "chapter": 2,
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "blackhole",
    "x": 650,
    "y": 290,
    "r": 18
   },
   {
    "kind": "blackhole",
    "x": 950,
    "y": 610,
    "r": 18
   }
  ],
  "shards": [
   [
    536,
    473
   ],
   [
    859,
    438
   ],
   [
    1146,
    424
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.10036,
   "p": 0.78
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Couloir",
  "chapter": 2,
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "repulsor",
    "x": 800,
    "y": 120,
    "r": 55
   },
   {
    "kind": "repulsor",
    "x": 800,
    "y": 780,
    "r": 55
   },
   {
    "kind": "blackhole",
    "x": 800,
    "y": 450,
    "r": 18
   }
  ],
  "shards": [
   [
    551,
    587
   ],
   [
    852,
    641
   ],
   [
    1128,
    561
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.38397,
   "p": 0.84
  }
 },
 {
  "preview": 1.05,
  "hue": 280,
  "name": "Spirale",
  "chapter": 2,
  "start": {
   "x": 200,
   "y": 800
  },
  "goal": {
   "x": 1300,
   "y": 450
  },
  "bodies": [
   {
    "kind": "blackhole",
    "x": 760,
    "y": 450,
    "r": 22
   },
   {
    "kind": "planet",
    "x": 1060,
    "y": 450,
    "r": 60,
    "hue": 40
   },
   {
    "kind": "repulsor",
    "x": 450,
    "y": 250,
    "r": 40
   }
  ],
  "shards": [
   [
    527,
    760
   ],
   [
    812,
    707
   ],
   [
    1075,
    615
   ]
  ],
  "walls": [],
  "solution": {
   "a": 6.16974,
   "p": 0.94
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Satellite",
  "chapter": 3,
  "hint": "Le temps ne s’écoule que lorsque la comète vole. Les lunes repartent toujours du même point.",
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 800,
    "y": 450,
    "r": 80,
    "hue": 210
   },
   {
    "kind": "planet",
    "r": 26,
    "hue": 30,
    "orbit": {
     "cx": 800,
     "cy": 450,
     "R": 210,
     "w": 1.1,
     "ph": 3.141592653589793
    }
   }
  ],
  "shards": [
   [
    533,
    557
   ],
   [
    868,
    598
   ],
   [
    1147,
    538
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.33598,
   "p": 0.94
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Barrière",
  "chapter": 3,
  "hint": "Les murs d’énergie détruisent la comète au moindre contact.",
  "start": {
   "x": 200,
   "y": 250
  },
  "goal": {
   "x": 1400,
   "y": 250
  },
  "walls": [
   [
    800,
    -60,
    800,
    560
   ]
  ],
  "bodies": [
   {
    "kind": "planet",
    "x": 1050,
    "y": 700,
    "r": 70,
    "hue": 140
   }
  ],
  "shards": [
   [
    400,
    580
   ],
   [
    1191,
    860
   ],
   [
    1331,
    708
   ]
  ],
  "solution": {
   "a": 1.15192,
   "p": 0.2
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Horloge",
  "chapter": 3,
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1400,
   "y": 450
  },
  "bodies": [
   {
    "kind": "blackhole",
    "x": 800,
    "y": 450,
    "r": 20
   },
   {
    "kind": "planet",
    "r": 30,
    "hue": 0,
    "orbit": {
     "cx": 800,
     "cy": 450,
     "R": 190,
     "w": 0.9,
     "ph": 0
    }
   },
   {
    "kind": "planet",
    "r": 30,
    "hue": 180,
    "orbit": {
     "cx": 800,
     "cy": 450,
     "R": 190,
     "w": 0.9,
     "ph": 3.141592653589793
    }
   }
  ],
  "shards": [
   [
    533,
    526
   ],
   [
    856,
    545
   ],
   [
    1140,
    491
   ]
  ],
  "walls": [],
  "solution": {
   "a": 0.23998,
   "p": 0.98
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Labyrinthe",
  "chapter": 3,
  "start": {
   "x": 200,
   "y": 200
  },
  "goal": {
   "x": 1400,
   "y": 700
  },
  "walls": [
   [
    560,
    -60,
    560,
    560
   ],
   [
    1060,
    340,
    1060,
    960
   ]
  ],
  "bodies": [
   {
    "kind": "planet",
    "x": 810,
    "y": 450,
    "r": 58,
    "hue": 280
   }
  ],
  "shards": [
   [
    1233,
    40
   ],
   [
    1306,
    122
   ],
   [
    1396,
    285
   ]
  ],
  "solution": {
   "a": 5.22726,
   "p": 0.2
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Système",
  "chapter": 3,
  "start": {
   "x": 150,
   "y": 800
  },
  "goal": {
   "x": 1450,
   "y": 110
  },
  "bodies": [
   {
    "kind": "planet",
    "x": 800,
    "y": 450,
    "r": 72,
    "hue": 45,
    "ring": true
   },
   {
    "kind": "planet",
    "r": 26,
    "hue": 200,
    "orbit": {
     "cx": 800,
     "cy": 450,
     "R": 220,
     "w": 0.75,
     "ph": 2.2
    }
   },
   {
    "kind": "planet",
    "r": 20,
    "hue": 330,
    "orbit": {
     "cx": 800,
     "cy": 450,
     "R": 350,
     "w": -0.5,
     "ph": 4
    }
   }
  ],
  "shards": [
   [
    464,
    499
   ],
   [
    807,
    272
   ],
   [
    1140,
    178
   ]
  ],
  "walls": [],
  "solution": {
   "a": 5.50215,
   "p": 0.9
  }
 },
 {
  "preview": 0.8,
  "hue": 25,
  "name": "Périhélie",
  "chapter": 3,
  "hint": "Dernière trajectoire. Tout ce que tu as appris, en un seul tir.",
  "start": {
   "x": 200,
   "y": 450
  },
  "goal": {
   "x": 1420,
   "y": 450
  },
  "walls": [
   [
    1180,
    270,
    1180,
    630
   ]
  ],
  "bodies": [
   {
    "kind": "blackhole",
    "x": 780,
    "y": 450,
    "r": 22
   },
   {
    "kind": "repulsor",
    "x": 780,
    "y": 130,
    "r": 40
   },
   {
    "kind": "planet",
    "r": 38,
    "hue": 170,
    "orbit": {
     "cx": 780,
     "cy": 450,
     "R": 270,
     "w": 0.6,
     "ph": 1.2
    }
   }
  ],
  "shards": [
   [
    1144,
    859
   ],
   [
    1231,
    790
   ],
   [
    1306,
    707
   ]
  ],
  "solution": {
   "a": 1.49662,
   "p": 0.28
  }
 }
];
