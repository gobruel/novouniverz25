import type { GroupWeekChart } from "@/domain/types";

/**
 * Chart dos grupos por semana — RESULTADO PROVISÓRIO (provisional: true).
 * Gerado uma vez a partir de rankings.ts por um script descartável, aplicando
 * as regras de regras-do-univer25.md › Cálculo do ranking. Não editar à mão:
 * a Parte B substitui este arquivo pelo motor do chart, com testes.
 */
export const groupWeekCharts: GroupWeekChart[] = [
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-16",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 63,
        "plays": 86,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 62
          },
          {
            "userId": "u-removido",
            "plays": 18
          },
          {
            "userId": "u-solange",
            "plays": 6
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "a-charli",
        "position": 2,
        "points": 45,
        "plays": 68,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 48
          },
          {
            "userId": "u-rafa",
            "plays": 20
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "a-ariana",
        "position": 3,
        "points": 43,
        "plays": 49,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 27
          },
          {
            "userId": "u-removido",
            "plays": 22
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 4,
        "points": 43,
        "plays": 43,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 33
          },
          {
            "userId": "u-removido",
            "plays": 10
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 5,
        "points": 42,
        "plays": 57,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 33
          },
          {
            "userId": "u-gabriel",
            "plays": 24
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "a-lesserafim",
        "position": 6,
        "points": 37,
        "plays": 71,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 60
          },
          {
            "userId": "u-gabriel",
            "plays": 11
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "a-slayyyter",
        "position": 7,
        "points": 36,
        "plays": 32,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 17
          },
          {
            "userId": "u-rafa",
            "plays": 15
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "a-glee",
        "position": 8,
        "points": 35,
        "plays": 49,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 40
          },
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "a-anitta",
        "position": 9,
        "points": 34,
        "plays": 34,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          },
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "a-kaya",
        "position": 10,
        "points": 33,
        "plays": 38,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 30
          },
          {
            "userId": "u-gabriel",
            "plays": 8
          }
        ],
        "chartRun": [
          10
        ]
      }
    ],
    "stats": {
      "debuts": 10,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 527
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-23",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-charli",
        "position": 1,
        "points": 47,
        "plays": 77,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 55
          },
          {
            "userId": "u-rafa",
            "plays": 22
          }
        ],
        "chartRun": [
          2,
          1
        ]
      },
      {
        "itemId": "a-ariana",
        "position": 2,
        "points": 44,
        "plays": 45,
        "movement": "up",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 25
          },
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          3,
          2
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 3,
        "points": 44,
        "plays": 42,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          },
          {
            "userId": "u-removido",
            "plays": 12
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "a-glee",
        "position": 4,
        "points": 41,
        "plays": 43,
        "movement": "up",
        "delta": 4,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 35
          },
          {
            "userId": "u-gabriel",
            "plays": 8
          }
        ],
        "chartRun": [
          8,
          4
        ]
      },
      {
        "itemId": "a-newjeans",
        "position": 5,
        "points": 25,
        "plays": 48,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 48
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "a-madonna",
        "position": 6,
        "points": 24,
        "plays": 50,
        "movement": "down",
        "delta": 5,
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 50
          }
        ],
        "chartRun": [
          1,
          6
        ]
      },
      {
        "itemId": "a-lesserafim",
        "position": 7,
        "points": 24,
        "plays": 47,
        "movement": "down",
        "delta": 1,
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 47
          }
        ],
        "chartRun": [
          6,
          7
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 8,
        "points": 23,
        "plays": 38,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 38
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "a-iu",
        "position": 9,
        "points": 23,
        "plays": 30,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 30
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "a-kaya",
        "position": 10,
        "points": 23,
        "plays": 20,
        "movement": "same",
        "peak": 10,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 20
          }
        ],
        "chartRun": [
          10,
          10
        ]
      }
    ],
    "stats": {
      "debuts": 4,
      "climbers": 3,
      "dropouts": 4,
      "totalPlays": 440
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-30",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 44,
        "plays": 84,
        "movement": "up",
        "delta": 5,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 70
          },
          {
            "userId": "u-solange",
            "plays": 14
          }
        ],
        "chartRun": [
          1,
          6,
          1
        ]
      },
      {
        "itemId": "a-lesserafim",
        "position": 2,
        "points": 42,
        "plays": 61,
        "movement": "up",
        "delta": 5,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 55
          },
          {
            "userId": "u-gabriel",
            "plays": 6
          }
        ],
        "chartRun": [
          6,
          7,
          2
        ]
      },
      {
        "itemId": "a-gal",
        "position": 3,
        "points": 25,
        "plays": 50,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 50
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 4,
        "points": 24,
        "plays": 44,
        "movement": "up",
        "delta": 4,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 44
          }
        ],
        "chartRun": [
          8,
          4
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 5,
        "points": 24,
        "plays": 38,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 38
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "a-iu",
        "position": 6,
        "points": 24,
        "plays": 33,
        "movement": "up",
        "delta": 3,
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 33
          }
        ],
        "chartRun": [
          9,
          6
        ]
      },
      {
        "itemId": "a-charli",
        "position": 7,
        "points": 23,
        "plays": 35,
        "movement": "down",
        "delta": 6,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          2,
          1,
          7
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 8,
        "points": 23,
        "plays": 30,
        "movement": "re-entry",
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          5,
          null,
          8
        ]
      },
      {
        "itemId": "a-newjeans",
        "position": 9,
        "points": 23,
        "plays": 30,
        "movement": "down",
        "delta": 4,
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 30
          }
        ],
        "chartRun": [
          5,
          9
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 10,
        "points": 22,
        "plays": 25,
        "movement": "re-entry",
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          4,
          null,
          10
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 4,
      "dropouts": 4,
      "totalPlays": 430
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-06",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-beyonce",
        "position": 1,
        "points": 70,
        "plays": 137,
        "movement": "up",
        "delta": 7,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 70
          },
          {
            "userId": "u-solange",
            "plays": 52
          },
          {
            "userId": "u-gabriel",
            "plays": 15
          }
        ],
        "chartRun": [
          5,
          null,
          8,
          1
        ]
      },
      {
        "itemId": "a-madonna",
        "position": 2,
        "points": 47,
        "plays": 94,
        "movement": "down",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 66
          },
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          1,
          6,
          1,
          2
        ]
      },
      {
        "itemId": "a-charli",
        "position": 3,
        "points": 47,
        "plays": 68,
        "movement": "up",
        "delta": 4,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          },
          {
            "userId": "u-theo",
            "plays": 28
          }
        ],
        "chartRun": [
          2,
          1,
          7,
          3
        ]
      },
      {
        "itemId": "a-robyn",
        "position": 4,
        "points": 40,
        "plays": 26,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 15
          },
          {
            "userId": "u-gabriel",
            "plays": 11
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 5,
        "points": 24,
        "plays": 41,
        "movement": "same",
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 41
          }
        ],
        "chartRun": [
          5,
          5
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 6,
        "points": 24,
        "plays": 35,
        "movement": "up",
        "delta": 4,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 35
          }
        ],
        "chartRun": [
          4,
          null,
          10,
          6
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 7,
        "points": 23,
        "plays": 39,
        "movement": "down",
        "delta": 3,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 39
          }
        ],
        "chartRun": [
          8,
          4,
          7
        ]
      },
      {
        "itemId": "a-gal",
        "position": 8,
        "points": 23,
        "plays": 33,
        "movement": "down",
        "delta": 5,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 33
          }
        ],
        "chartRun": [
          3,
          8
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 9,
        "points": 22,
        "plays": 26,
        "movement": "re-entry",
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 26
          }
        ],
        "chartRun": [
          3,
          null,
          9
        ]
      },
      {
        "itemId": "a-kylie",
        "position": 10,
        "points": 22,
        "plays": 20,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 20
          }
        ],
        "chartRun": [
          10
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 3,
      "dropouts": 3,
      "totalPlays": 519
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-13",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 50,
        "plays": 105,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 58
          },
          {
            "userId": "u-solange",
            "plays": 47
          }
        ],
        "chartRun": [
          1,
          6,
          1,
          2,
          1
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 2,
        "points": 24,
        "plays": 41,
        "movement": "up",
        "delta": 5,
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 41
          }
        ],
        "chartRun": [
          8,
          4,
          7,
          2
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 3,
        "points": 24,
        "plays": 40,
        "movement": "down",
        "delta": 2,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 40
          }
        ],
        "chartRun": [
          5,
          null,
          8,
          1,
          3
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 4,
        "points": 23,
        "plays": 35,
        "movement": "up",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 35
          }
        ],
        "chartRun": [
          5,
          5,
          4
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 5,
        "points": 23,
        "plays": 32,
        "movement": "up",
        "delta": 4,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 32
          }
        ],
        "chartRun": [
          3,
          null,
          9,
          5
        ]
      },
      {
        "itemId": "a-charli",
        "position": 6,
        "points": 22,
        "plays": 30,
        "movement": "down",
        "delta": 3,
        "peak": 1,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          2,
          1,
          7,
          3,
          6
        ]
      },
      {
        "itemId": "a-gal",
        "position": 7,
        "points": 22,
        "plays": 30,
        "movement": "up",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          3,
          8,
          7
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 8,
        "points": 21,
        "plays": 27,
        "movement": "down",
        "delta": 2,
        "peak": 4,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 27
          }
        ],
        "chartRun": [
          4,
          null,
          10,
          6,
          8
        ]
      },
      {
        "itemId": "a-marina",
        "position": 9,
        "points": 21,
        "plays": 22,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "a-kylie",
        "position": 10,
        "points": 20,
        "plays": 18,
        "movement": "same",
        "peak": 10,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          10,
          10
        ]
      }
    ],
    "stats": {
      "debuts": 1,
      "climbers": 5,
      "dropouts": 1,
      "totalPlays": 380
    },
    "unavailableUserIds": [
      "u-theo"
    ]
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-16",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-360",
        "position": 1,
        "points": 46,
        "plays": 33,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          },
          {
            "userId": "u-rafa",
            "plays": 8
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 2,
        "points": 45,
        "plays": 26,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          },
          {
            "userId": "u-removido",
            "plays": 8
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "t-longa",
        "position": 3,
        "points": 42,
        "plays": 25,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 20
          },
          {
            "userId": "u-gabriel",
            "plays": 5
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "t-vogue",
        "position": 4,
        "points": 42,
        "plays": 18,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          },
          {
            "userId": "u-solange",
            "plays": 6
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "t-antifragile",
        "position": 5,
        "points": 25,
        "plays": 30,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 30
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "t-bring",
        "position": 6,
        "points": 25,
        "plays": 30,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 7,
        "points": 25,
        "plays": 25,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 25
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-supernatural",
        "position": 8,
        "points": 24,
        "plays": 28,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 28
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 9,
        "points": 24,
        "plays": 20,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "t-yes-and",
        "position": 10,
        "points": 24,
        "plays": 15,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 15
          }
        ],
        "chartRun": [
          10
        ]
      }
    ],
    "stats": {
      "debuts": 10,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 250
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-23",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-360",
        "position": 1,
        "points": 48,
        "plays": 38,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          },
          {
            "userId": "u-rafa",
            "plays": 10
          }
        ],
        "chartRun": [
          1,
          1
        ]
      },
      {
        "itemId": "t-espresso",
        "position": 2,
        "points": 46,
        "plays": 24,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 15
          },
          {
            "userId": "u-removido",
            "plays": 9
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "t-supernatural",
        "position": 3,
        "points": 25,
        "plays": 25,
        "movement": "up",
        "delta": 5,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 25
          }
        ],
        "chartRun": [
          8,
          3
        ]
      },
      {
        "itemId": "t-yes-and",
        "position": 4,
        "points": 25,
        "plays": 18,
        "movement": "up",
        "delta": 6,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 18
          }
        ],
        "chartRun": [
          10,
          4
        ]
      },
      {
        "itemId": "t-bring",
        "position": 5,
        "points": 24,
        "plays": 26,
        "movement": "up",
        "delta": 1,
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 26
          }
        ],
        "chartRun": [
          6,
          5
        ]
      },
      {
        "itemId": "t-antifragile",
        "position": 6,
        "points": 24,
        "plays": 24,
        "movement": "down",
        "delta": 1,
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 24
          }
        ],
        "chartRun": [
          5,
          6
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 7,
        "points": 23,
        "plays": 22,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-360-remix",
        "position": 8,
        "points": 21,
        "plays": 12,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "t-dancing-own",
        "position": 9,
        "points": 20,
        "plays": 9,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          9
        ]
      }
    ],
    "stats": {
      "debuts": 4,
      "climbers": 3,
      "dropouts": 5,
      "totalPlays": 198
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-30",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-vogue",
        "position": 1,
        "points": 44,
        "plays": 20,
        "movement": "re-entry",
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 10
          },
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          4,
          null,
          1
        ]
      },
      {
        "itemId": "t-bring",
        "position": 2,
        "points": 25,
        "plays": 35,
        "movement": "up",
        "delta": 3,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          6,
          5,
          2
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 3,
        "points": 25,
        "plays": 28,
        "movement": "re-entry",
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          7,
          null,
          3
        ]
      },
      {
        "itemId": "t-antifragile",
        "position": 4,
        "points": 25,
        "plays": 26,
        "movement": "up",
        "delta": 2,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 26
          }
        ],
        "chartRun": [
          5,
          6,
          4
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 5,
        "points": 24,
        "plays": 28,
        "movement": "up",
        "delta": 2,
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          }
        ],
        "chartRun": [
          7,
          5
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 6,
        "points": 24,
        "plays": 22,
        "movement": "re-entry",
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          9,
          null,
          6
        ]
      },
      {
        "itemId": "t-first-love",
        "position": 7,
        "points": 24,
        "plays": 14,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 14
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 8,
        "points": 23,
        "plays": 18,
        "movement": "re-entry",
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          2,
          null,
          8
        ]
      },
      {
        "itemId": "t-yes-and",
        "position": 9,
        "points": 23,
        "plays": 6,
        "movement": "down",
        "delta": 5,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 6
          }
        ],
        "chartRun": [
          10,
          4,
          9
        ]
      },
      {
        "itemId": "t-houdini",
        "position": 10,
        "points": 22,
        "plays": 12,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          10
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 3,
      "dropouts": 5,
      "totalPlays": 209
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-06",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-texas-holdem",
        "position": 1,
        "points": 50,
        "plays": 68,
        "movement": "up",
        "delta": 5,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 38
          },
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          9,
          null,
          6,
          1
        ]
      },
      {
        "itemId": "t-bring",
        "position": 2,
        "points": 48,
        "plays": 45,
        "movement": "same",
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 33
          },
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          6,
          5,
          2,
          2
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 3,
        "points": 24,
        "plays": 25,
        "movement": "up",
        "delta": 2,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          7,
          5,
          3
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 4,
        "points": 24,
        "plays": 24,
        "movement": "down",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 24
          }
        ],
        "chartRun": [
          7,
          null,
          3,
          4
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 5,
        "points": 24,
        "plays": 15,
        "movement": "up",
        "delta": 3,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 15
          }
        ],
        "chartRun": [
          2,
          null,
          8,
          5
        ]
      },
      {
        "itemId": "t-360",
        "position": 6,
        "points": 23,
        "plays": 20,
        "movement": "re-entry",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          1,
          1,
          null,
          6
        ]
      },
      {
        "itemId": "t-dancing-own",
        "position": 7,
        "points": 23,
        "plays": 10,
        "movement": "re-entry",
        "peak": 7,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 10
          }
        ],
        "chartRun": [
          9,
          null,
          7
        ]
      },
      {
        "itemId": "t-espresso",
        "position": 8,
        "points": 22,
        "plays": 16,
        "movement": "re-entry",
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 16
          }
        ],
        "chartRun": [
          2,
          null,
          8
        ]
      },
      {
        "itemId": "t-envolver",
        "position": 9,
        "points": 22,
        "plays": 8,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 8
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "t-yes-and",
        "position": 10,
        "points": 21,
        "plays": 12,
        "movement": "down",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          10,
          4,
          9,
          10
        ]
      }
    ],
    "stats": {
      "debuts": 1,
      "climbers": 3,
      "dropouts": 4,
      "totalPlays": 243
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-13",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-bring",
        "position": 1,
        "points": 49,
        "plays": 54,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          },
          {
            "userId": "u-solange",
            "plays": 26
          }
        ],
        "chartRun": [
          6,
          5,
          2,
          2,
          1
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 2,
        "points": 25,
        "plays": 30,
        "movement": "up",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          7,
          5,
          3,
          2
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 3,
        "points": 24,
        "plays": 20,
        "movement": "down",
        "delta": 2,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          9,
          null,
          6,
          1,
          3
        ]
      },
      {
        "itemId": "t-espresso",
        "position": 4,
        "points": 23,
        "plays": 22,
        "movement": "up",
        "delta": 4,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          2,
          null,
          8,
          4
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 5,
        "points": 23,
        "plays": 18,
        "movement": "down",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 18
          }
        ],
        "chartRun": [
          7,
          null,
          3,
          4,
          5
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 6,
        "points": 22,
        "plays": 19,
        "movement": "down",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 19
          }
        ],
        "chartRun": [
          2,
          null,
          8,
          5,
          6
        ]
      },
      {
        "itemId": "t-first-love",
        "position": 7,
        "points": 22,
        "plays": 10,
        "movement": "re-entry",
        "peak": 7,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          7,
          null,
          7
        ]
      },
      {
        "itemId": "t-padam",
        "position": 8,
        "points": 21,
        "plays": 14,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 14
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "t-vogue",
        "position": 9,
        "points": 20,
        "plays": 9,
        "movement": "re-entry",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          4,
          null,
          1,
          null,
          9
        ]
      }
    ],
    "stats": {
      "debuts": 1,
      "climbers": 3,
      "dropouts": 4,
      "totalPlays": 196
    },
    "unavailableUserIds": [
      "u-theo"
    ]
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-16",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-eternal-sunshine",
        "position": 1,
        "points": 69,
        "plays": 40,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 20
          },
          {
            "userId": "u-gabriel",
            "plays": 12
          },
          {
            "userId": "u-rafa",
            "plays": 8
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "al-brat",
        "position": 2,
        "points": 49,
        "plays": 45,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          },
          {
            "userId": "u-rafa",
            "plays": 10
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "al-batida",
        "position": 3,
        "points": 43,
        "plays": 18,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 10
          },
          {
            "userId": "u-gabriel",
            "plays": 8
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "al-confessions-2",
        "position": 4,
        "points": 25,
        "plays": 40,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 5,
        "points": 25,
        "plays": 30,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 6,
        "points": 24,
        "plays": 25,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 25
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 7,
        "points": 23,
        "plays": 25,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "al-motomami",
        "position": 8,
        "points": 23,
        "plays": 15,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 15
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 9,
        "points": 22,
        "plays": 20,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "al-confessions",
        "position": 10,
        "points": 22,
        "plays": 8,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 8
          }
        ],
        "chartRun": [
          10
        ]
      }
    ],
    "stats": {
      "debuts": 10,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 266
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-23",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-brat",
        "position": 1,
        "points": 50,
        "plays": 57,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 45
          },
          {
            "userId": "u-rafa",
            "plays": 12
          }
        ],
        "chartRun": [
          2,
          1
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 2,
        "points": 46,
        "plays": 30,
        "movement": "up",
        "delta": 5,
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          },
          {
            "userId": "u-removido",
            "plays": 10
          }
        ],
        "chartRun": [
          7,
          2
        ]
      },
      {
        "itemId": "al-eternal-sunshine",
        "position": 3,
        "points": 25,
        "plays": 15,
        "movement": "down",
        "delta": 2,
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-removido",
            "plays": 15
          }
        ],
        "chartRun": [
          1,
          3
        ]
      },
      {
        "itemId": "al-confessions-2",
        "position": 4,
        "points": 24,
        "plays": 38,
        "movement": "same",
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 38
          }
        ],
        "chartRun": [
          4,
          4
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 5,
        "points": 23,
        "plays": 30,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 6,
        "points": 21,
        "plays": 15,
        "movement": "up",
        "delta": 3,
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 15
          }
        ],
        "chartRun": [
          9,
          6
        ]
      }
    ],
    "stats": {
      "debuts": 1,
      "climbers": 3,
      "dropouts": 5,
      "totalPlays": 185
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-10-30",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-confessions-2",
        "position": 1,
        "points": 25,
        "plays": 50,
        "movement": "up",
        "delta": 3,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 50
          }
        ],
        "chartRun": [
          4,
          4,
          1
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 2,
        "points": 25,
        "plays": 35,
        "movement": "re-entry",
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 35
          }
        ],
        "chartRun": [
          5,
          null,
          2
        ]
      },
      {
        "itemId": "al-eternal-sunshine",
        "position": 3,
        "points": 25,
        "plays": 9,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-rafa",
            "plays": 9
          }
        ],
        "chartRun": [
          1,
          3,
          3
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 4,
        "points": 24,
        "plays": 40,
        "movement": "up",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          }
        ],
        "chartRun": [
          5,
          4
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 5,
        "points": 24,
        "plays": 22,
        "movement": "re-entry",
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          6,
          null,
          5
        ]
      },
      {
        "itemId": "al-brat",
        "position": 6,
        "points": 23,
        "plays": 25,
        "movement": "down",
        "delta": 5,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          2,
          1,
          6
        ]
      },
      {
        "itemId": "al-homogenic",
        "position": 7,
        "points": 23,
        "plays": 10,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 8,
        "points": 22,
        "plays": 18,
        "movement": "down",
        "delta": 2,
        "peak": 6,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          9,
          6,
          8
        ]
      },
      {
        "itemId": "al-radical",
        "position": 9,
        "points": 21,
        "plays": 12,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          9
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 2,
      "dropouts": 1,
      "totalPlays": 221
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-06",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-cowboy-carter",
        "position": 1,
        "points": 50,
        "plays": 95,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 55
          },
          {
            "userId": "u-solange",
            "plays": 40
          }
        ],
        "chartRun": [
          5,
          null,
          2,
          1
        ]
      },
      {
        "itemId": "al-confessions-2",
        "position": 2,
        "points": 48,
        "plays": 60,
        "movement": "down",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 48
          },
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          4,
          4,
          1,
          2
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 3,
        "points": 24,
        "plays": 35,
        "movement": "up",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          5,
          4,
          3
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 4,
        "points": 24,
        "plays": 20,
        "movement": "up",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          6,
          null,
          5,
          4
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 5,
        "points": 24,
        "plays": 12,
        "movement": "up",
        "delta": 3,
        "peak": 5,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 12
          }
        ],
        "chartRun": [
          9,
          6,
          8,
          5
        ]
      },
      {
        "itemId": "al-brat",
        "position": 6,
        "points": 23,
        "plays": 28,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          }
        ],
        "chartRun": [
          2,
          1,
          6,
          6
        ]
      },
      {
        "itemId": "al-homogenic",
        "position": 7,
        "points": 23,
        "plays": 8,
        "movement": "same",
        "peak": 7,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-theo",
            "plays": 8
          }
        ],
        "chartRun": [
          7,
          7
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 8,
        "points": 22,
        "plays": 20,
        "movement": "re-entry",
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          7,
          2,
          null,
          8
        ]
      },
      {
        "itemId": "al-eternal-sunshine",
        "position": 9,
        "points": 21,
        "plays": 14,
        "movement": "down",
        "delta": 6,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 14
          }
        ],
        "chartRun": [
          1,
          3,
          3,
          9
        ]
      }
    ],
    "stats": {
      "debuts": 0,
      "climbers": 4,
      "dropouts": 1,
      "totalPlays": 292
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-univerzais",
    "weekId": "w-2026-11-13",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-confessions-2",
        "position": 1,
        "points": 49,
        "plays": 70,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          },
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          4,
          4,
          1,
          2,
          1
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 2,
        "points": 25,
        "plays": 42,
        "movement": "up",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 42
          }
        ],
        "chartRun": [
          5,
          4,
          3,
          2
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 3,
        "points": 24,
        "plays": 28,
        "movement": "down",
        "delta": 2,
        "peak": 1,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          5,
          null,
          2,
          1,
          3
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 4,
        "points": 23,
        "plays": 30,
        "movement": "up",
        "delta": 4,
        "peak": 2,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          7,
          2,
          null,
          8,
          4
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 5,
        "points": 23,
        "plays": 15,
        "movement": "down",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 4,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 15
          }
        ],
        "chartRun": [
          6,
          null,
          5,
          4,
          5
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 6,
        "points": 22,
        "plays": 22,
        "movement": "down",
        "delta": 1,
        "peak": 5,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          9,
          6,
          8,
          5,
          6
        ]
      },
      {
        "itemId": "al-brat",
        "position": 7,
        "points": 21,
        "plays": 18,
        "movement": "down",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 5,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          2,
          1,
          6,
          6,
          7
        ]
      }
    ],
    "stats": {
      "debuts": 0,
      "climbers": 3,
      "dropouts": 2,
      "totalPlays": 225
    },
    "unavailableUserIds": [
      "u-theo"
    ]
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-10-30",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 44,
        "plays": 84,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 70
          },
          {
            "userId": "u-solange",
            "plays": 14
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "a-gal",
        "position": 2,
        "points": 25,
        "plays": 50,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 50
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 3,
        "points": 24,
        "plays": 44,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 44
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 4,
        "points": 24,
        "plays": 38,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 38
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "a-charli",
        "position": 5,
        "points": 23,
        "plays": 35,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 6,
        "points": 23,
        "plays": 30,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 7,
        "points": 22,
        "plays": 25,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "a-marina",
        "position": 8,
        "points": 22,
        "plays": 25,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 25
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 9,
        "points": 21,
        "plays": 22,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          9
        ]
      },
      {
        "itemId": "a-tems",
        "position": 10,
        "points": 21,
        "plays": 20,
        "movement": "new",
        "peak": 10,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          10
        ]
      },
      {
        "itemId": "a-dualipa",
        "position": 11,
        "points": 20,
        "plays": 18,
        "movement": "new",
        "peak": 11,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          11
        ]
      },
      {
        "itemId": "a-rosalia",
        "position": 12,
        "points": 20,
        "plays": 17,
        "movement": "new",
        "peak": 12,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 17
          }
        ],
        "chartRun": [
          12
        ]
      },
      {
        "itemId": "a-kylie",
        "position": 13,
        "points": 19,
        "plays": 12,
        "movement": "new",
        "peak": 13,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          13
        ]
      },
      {
        "itemId": "a-ludmilla",
        "position": 14,
        "points": 18,
        "plays": 9,
        "movement": "new",
        "peak": 14,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 9
          }
        ],
        "chartRun": [
          14
        ]
      },
      {
        "itemId": "a-slayyyter",
        "position": 15,
        "points": 18,
        "plays": 9,
        "movement": "new",
        "peak": 15,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          15
        ]
      },
      {
        "itemId": "a-lesserafim",
        "position": 16,
        "points": 17,
        "plays": 6,
        "movement": "new",
        "peak": 16,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 6
          }
        ],
        "chartRun": [
          16
        ]
      }
    ],
    "stats": {
      "debuts": 16,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 444
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-06",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 47,
        "plays": 94,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 66
          },
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          1,
          1
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 2,
        "points": 45,
        "plays": 67,
        "movement": "up",
        "delta": 4,
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 52
          },
          {
            "userId": "u-gabriel",
            "plays": 15
          }
        ],
        "chartRun": [
          6,
          2
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 3,
        "points": 24,
        "plays": 41,
        "movement": "up",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 41
          }
        ],
        "chartRun": [
          4,
          3
        ]
      },
      {
        "itemId": "a-charli",
        "position": 4,
        "points": 24,
        "plays": 40,
        "movement": "up",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          }
        ],
        "chartRun": [
          5,
          4
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 5,
        "points": 23,
        "plays": 39,
        "movement": "down",
        "delta": 2,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 39
          }
        ],
        "chartRun": [
          3,
          5
        ]
      },
      {
        "itemId": "a-gal",
        "position": 6,
        "points": 23,
        "plays": 33,
        "movement": "down",
        "delta": 4,
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 33
          }
        ],
        "chartRun": [
          2,
          6
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 7,
        "points": 22,
        "plays": 26,
        "movement": "up",
        "delta": 2,
        "peak": 7,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 26
          }
        ],
        "chartRun": [
          9,
          7
        ]
      },
      {
        "itemId": "a-ariana",
        "position": 8,
        "points": 21,
        "plays": 22,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "a-tems",
        "position": 9,
        "points": 21,
        "plays": 20,
        "movement": "up",
        "delta": 1,
        "peak": 9,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          10,
          9
        ]
      },
      {
        "itemId": "a-marina",
        "position": 10,
        "points": 20,
        "plays": 18,
        "movement": "down",
        "delta": 2,
        "peak": 8,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 18
          }
        ],
        "chartRun": [
          8,
          10
        ]
      },
      {
        "itemId": "a-anitta",
        "position": 11,
        "points": 19,
        "plays": 12,
        "movement": "new",
        "peak": 11,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          11
        ]
      },
      {
        "itemId": "a-robyn",
        "position": 12,
        "points": 19,
        "plays": 11,
        "movement": "new",
        "peak": 12,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 11
          }
        ],
        "chartRun": [
          12
        ]
      },
      {
        "itemId": "a-rosalia",
        "position": 13,
        "points": 18,
        "plays": 10,
        "movement": "down",
        "delta": 1,
        "peak": 12,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          12,
          13
        ]
      },
      {
        "itemId": "a-pabllo",
        "position": 14,
        "points": 18,
        "plays": 8,
        "movement": "new",
        "peak": 14,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 8
          }
        ],
        "chartRun": [
          14
        ]
      }
    ],
    "stats": {
      "debuts": 4,
      "climbers": 5,
      "dropouts": 6,
      "totalPlays": 441
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-13",
    "category": "artist",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "a-madonna",
        "position": 1,
        "points": 50,
        "plays": 105,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 58
          },
          {
            "userId": "u-solange",
            "plays": 47
          }
        ],
        "chartRun": [
          1,
          1,
          1
        ]
      },
      {
        "itemId": "a-gaga",
        "position": 2,
        "points": 24,
        "plays": 41,
        "movement": "up",
        "delta": 3,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 41
          }
        ],
        "chartRun": [
          3,
          5,
          2
        ]
      },
      {
        "itemId": "a-beyonce",
        "position": 3,
        "points": 24,
        "plays": 40,
        "movement": "down",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 40
          }
        ],
        "chartRun": [
          6,
          2,
          3
        ]
      },
      {
        "itemId": "a-caetano",
        "position": 4,
        "points": 23,
        "plays": 35,
        "movement": "down",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 35
          }
        ],
        "chartRun": [
          4,
          3,
          4
        ]
      },
      {
        "itemId": "a-sabrina",
        "position": 5,
        "points": 23,
        "plays": 32,
        "movement": "up",
        "delta": 2,
        "peak": 5,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 32
          }
        ],
        "chartRun": [
          9,
          7,
          5
        ]
      },
      {
        "itemId": "a-charli",
        "position": 6,
        "points": 22,
        "plays": 30,
        "movement": "down",
        "delta": 2,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          5,
          4,
          6
        ]
      },
      {
        "itemId": "a-gal",
        "position": 7,
        "points": 22,
        "plays": 30,
        "movement": "down",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          2,
          6,
          7
        ]
      },
      {
        "itemId": "a-chappell",
        "position": 8,
        "points": 21,
        "plays": 27,
        "movement": "re-entry",
        "peak": 7,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 27
          }
        ],
        "chartRun": [
          7,
          null,
          8
        ]
      },
      {
        "itemId": "a-marina",
        "position": 9,
        "points": 21,
        "plays": 22,
        "movement": "up",
        "delta": 1,
        "peak": 8,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          8,
          10,
          9
        ]
      },
      {
        "itemId": "a-kylie",
        "position": 10,
        "points": 20,
        "plays": 18,
        "movement": "re-entry",
        "peak": 10,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          13,
          null,
          10
        ]
      },
      {
        "itemId": "a-tems",
        "position": 11,
        "points": 20,
        "plays": 18,
        "movement": "down",
        "delta": 2,
        "peak": 9,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 18
          }
        ],
        "chartRun": [
          10,
          9,
          11
        ]
      },
      {
        "itemId": "a-ariana",
        "position": 12,
        "points": 19,
        "plays": 14,
        "movement": "down",
        "delta": 4,
        "peak": 8,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 14
          }
        ],
        "chartRun": [
          8,
          12
        ]
      },
      {
        "itemId": "a-utada",
        "position": 13,
        "points": 19,
        "plays": 12,
        "movement": "new",
        "peak": 13,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          13
        ]
      },
      {
        "itemId": "a-rosalia",
        "position": 14,
        "points": 18,
        "plays": 9,
        "movement": "down",
        "delta": 1,
        "peak": 12,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          12,
          13,
          14
        ]
      },
      {
        "itemId": "a-fka",
        "position": 15,
        "points": 18,
        "plays": 8,
        "movement": "new",
        "peak": 15,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 8
          }
        ],
        "chartRun": [
          15
        ]
      },
      {
        "itemId": "a-anitta",
        "position": 16,
        "points": 17,
        "plays": 7,
        "movement": "down",
        "delta": 5,
        "peak": 11,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 7
          }
        ],
        "chartRun": [
          11,
          16
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 3,
      "dropouts": 2,
      "totalPlays": 448
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-10-30",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-vogue",
        "position": 1,
        "points": 44,
        "plays": 20,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          },
          {
            "userId": "u-gabriel",
            "plays": 10
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "t-bring",
        "position": 2,
        "points": 25,
        "plays": 35,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 3,
        "points": 25,
        "plays": 28,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 4,
        "points": 24,
        "plays": 28,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 5,
        "points": 24,
        "plays": 22,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 6,
        "points": 23,
        "plays": 18,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "t-houdini",
        "position": 7,
        "points": 22,
        "plays": 12,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-360",
        "position": 8,
        "points": 20,
        "plays": 8,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 8
          }
        ],
        "chartRun": [
          8
        ]
      }
    ],
    "stats": {
      "debuts": 8,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 171
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-06",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-bring",
        "position": 1,
        "points": 48,
        "plays": 45,
        "movement": "up",
        "delta": 1,
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 33
          },
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          2,
          1
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 2,
        "points": 25,
        "plays": 30,
        "movement": "up",
        "delta": 3,
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          5,
          2
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 3,
        "points": 24,
        "plays": 25,
        "movement": "up",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          4,
          3
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 4,
        "points": 24,
        "plays": 24,
        "movement": "down",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 24
          }
        ],
        "chartRun": [
          3,
          4
        ]
      },
      {
        "itemId": "t-360",
        "position": 5,
        "points": 23,
        "plays": 20,
        "movement": "up",
        "delta": 3,
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          8,
          5
        ]
      },
      {
        "itemId": "t-espresso",
        "position": 6,
        "points": 22,
        "plays": 16,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 16
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "t-envolver",
        "position": 7,
        "points": 22,
        "plays": 8,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 8
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-yes-and",
        "position": 8,
        "points": 21,
        "plays": 12,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "t-longa",
        "position": 9,
        "points": 20,
        "plays": 6,
        "movement": "new",
        "peak": 9,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 6
          }
        ],
        "chartRun": [
          9
        ]
      }
    ],
    "stats": {
      "debuts": 4,
      "climbers": 4,
      "dropouts": 3,
      "totalPlays": 186
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-13",
    "category": "track",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "t-bring",
        "position": 1,
        "points": 49,
        "plays": 54,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          },
          {
            "userId": "u-solange",
            "plays": 26
          }
        ],
        "chartRun": [
          2,
          1,
          1
        ]
      },
      {
        "itemId": "t-abracadabra",
        "position": 2,
        "points": 25,
        "plays": 30,
        "movement": "up",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          4,
          3,
          2
        ]
      },
      {
        "itemId": "t-texas-holdem",
        "position": 3,
        "points": 24,
        "plays": 20,
        "movement": "down",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          5,
          2,
          3
        ]
      },
      {
        "itemId": "t-espresso",
        "position": 4,
        "points": 23,
        "plays": 22,
        "movement": "up",
        "delta": 2,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          6,
          4
        ]
      },
      {
        "itemId": "t-sozinho",
        "position": 5,
        "points": 23,
        "plays": 18,
        "movement": "down",
        "delta": 1,
        "peak": 3,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 18
          }
        ],
        "chartRun": [
          3,
          4,
          5
        ]
      },
      {
        "itemId": "t-pink-pony",
        "position": 6,
        "points": 22,
        "plays": 19,
        "movement": "re-entry",
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 19
          }
        ],
        "chartRun": [
          6,
          null,
          6
        ]
      },
      {
        "itemId": "t-first-love",
        "position": 7,
        "points": 22,
        "plays": 10,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "t-padam",
        "position": 8,
        "points": 21,
        "plays": 14,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 14
          }
        ],
        "chartRun": [
          8
        ]
      },
      {
        "itemId": "t-vogue",
        "position": 9,
        "points": 20,
        "plays": 9,
        "movement": "re-entry",
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 9
          }
        ],
        "chartRun": [
          1,
          null,
          9
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 2,
      "dropouts": 4,
      "totalPlays": 196
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-10-30",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-confessions-2",
        "position": 1,
        "points": 25,
        "plays": 50,
        "movement": "new",
        "peak": 1,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 50
          }
        ],
        "chartRun": [
          1
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 2,
        "points": 25,
        "plays": 35,
        "movement": "new",
        "peak": 2,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 35
          }
        ],
        "chartRun": [
          2
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 3,
        "points": 24,
        "plays": 40,
        "movement": "new",
        "peak": 3,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          }
        ],
        "chartRun": [
          3
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 4,
        "points": 24,
        "plays": 22,
        "movement": "new",
        "peak": 4,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 22
          }
        ],
        "chartRun": [
          4
        ]
      },
      {
        "itemId": "al-brat",
        "position": 5,
        "points": 23,
        "plays": 25,
        "movement": "new",
        "peak": 5,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 25
          }
        ],
        "chartRun": [
          5
        ]
      },
      {
        "itemId": "al-homogenic",
        "position": 6,
        "points": 23,
        "plays": 10,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 10
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 7,
        "points": 22,
        "plays": 18,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          7
        ]
      },
      {
        "itemId": "al-radical",
        "position": 8,
        "points": 21,
        "plays": 12,
        "movement": "new",
        "peak": 8,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 12
          }
        ],
        "chartRun": [
          8
        ]
      }
    ],
    "stats": {
      "debuts": 8,
      "climbers": 0,
      "dropouts": 0,
      "totalPlays": 212
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-06",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-confessions-2",
        "position": 1,
        "points": 48,
        "plays": 60,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 48
          },
          {
            "userId": "u-solange",
            "plays": 12
          }
        ],
        "chartRun": [
          1,
          1
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 2,
        "points": 25,
        "plays": 40,
        "movement": "same",
        "peak": 2,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 40
          }
        ],
        "chartRun": [
          2,
          2
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 3,
        "points": 24,
        "plays": 35,
        "movement": "same",
        "peak": 3,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 35
          }
        ],
        "chartRun": [
          3,
          3
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 4,
        "points": 24,
        "plays": 20,
        "movement": "same",
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 20
          }
        ],
        "chartRun": [
          4,
          4
        ]
      },
      {
        "itemId": "al-brat",
        "position": 5,
        "points": 23,
        "plays": 28,
        "movement": "same",
        "peak": 5,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 28
          }
        ],
        "chartRun": [
          5,
          5
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 6,
        "points": 22,
        "plays": 20,
        "movement": "new",
        "peak": 6,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 20
          }
        ],
        "chartRun": [
          6
        ]
      },
      {
        "itemId": "al-eternal-sunshine",
        "position": 7,
        "points": 21,
        "plays": 14,
        "movement": "new",
        "peak": 7,
        "weeksOnChart": 1,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 14
          }
        ],
        "chartRun": [
          7
        ]
      }
    ],
    "stats": {
      "debuts": 2,
      "climbers": 0,
      "dropouts": 3,
      "totalPlays": 217
    },
    "unavailableUserIds": []
  },
  {
    "groupId": "g-madrugada",
    "weekId": "w-2026-11-13",
    "category": "album",
    "status": "closed",
    "provisional": true,
    "entries": [
      {
        "itemId": "al-confessions-2",
        "position": 1,
        "points": 49,
        "plays": 70,
        "movement": "same",
        "peak": 1,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 40
          },
          {
            "userId": "u-solange",
            "plays": 30
          }
        ],
        "chartRun": [
          1,
          1,
          1
        ]
      },
      {
        "itemId": "al-mayhem",
        "position": 2,
        "points": 25,
        "plays": 42,
        "movement": "up",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 42
          }
        ],
        "chartRun": [
          3,
          3,
          2
        ]
      },
      {
        "itemId": "al-cowboy-carter",
        "position": 3,
        "points": 24,
        "plays": 28,
        "movement": "down",
        "delta": 1,
        "peak": 2,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 28
          }
        ],
        "chartRun": [
          2,
          2,
          3
        ]
      },
      {
        "itemId": "al-short-n-sweet",
        "position": 4,
        "points": 23,
        "plays": 30,
        "movement": "up",
        "delta": 2,
        "peak": 4,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 30
          }
        ],
        "chartRun": [
          6,
          4
        ]
      },
      {
        "itemId": "al-vicio",
        "position": 5,
        "points": 23,
        "plays": 15,
        "movement": "down",
        "delta": 1,
        "peak": 4,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-solange",
            "plays": 15
          }
        ],
        "chartRun": [
          4,
          4,
          5
        ]
      },
      {
        "itemId": "al-midwest",
        "position": 6,
        "points": 22,
        "plays": 22,
        "movement": "re-entry",
        "peak": 6,
        "weeksOnChart": 2,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 22
          }
        ],
        "chartRun": [
          7,
          null,
          6
        ]
      },
      {
        "itemId": "al-brat",
        "position": 7,
        "points": 21,
        "plays": 18,
        "movement": "down",
        "delta": 2,
        "peak": 5,
        "weeksOnChart": 3,
        "listeners": [
          {
            "userId": "u-gabriel",
            "plays": 18
          }
        ],
        "chartRun": [
          5,
          5,
          7
        ]
      }
    ],
    "stats": {
      "debuts": 0,
      "climbers": 2,
      "dropouts": 1,
      "totalPlays": 225
    },
    "unavailableUserIds": []
  }
];
