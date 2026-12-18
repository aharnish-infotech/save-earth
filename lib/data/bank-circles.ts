// ORBIT Compliance ERP — Bank controlling offices used for report-template scope.
//
// "Circle" is the generic term in the UI. What each bank actually calls this
// level differs (SBI → LHO, Canara → Circle Office, BoB/PNB → Zone, UBI → Region),
// so the label comes from CIRCLE_LEVEL_LABEL. In production both lists are read
// from the bank hierarchy (`org_units` where level = the bank's circle level).

export interface CircleEntry {
  code: string;  // unique within a bank, e.g. "LHO-BHO"
  name: string;  // display name, e.g. "Bhopal"
}

const CIRCLE_LEVEL_LABEL: Record<string, { short: string; long: string }> = {
  SBIN: { short: "LHO",    long: "Local Head Office (LHO)" },
  CNRB: { short: "Circle", long: "Circle Office (CO)"       },
  UBIN: { short: "Region", long: "Regional Office (RO)"     },
};
const DEFAULT_LEVEL_LABEL = { short: "Zone", long: "Zonal Office (ZO)" };

export const getCircleLevelLabel = (ifscCode: string) =>
  CIRCLE_LEVEL_LABEL[ifscCode] ?? DEFAULT_LEVEL_LABEL;

export const BANK_CIRCLES: Record<string, CircleEntry[]> = {
  SBIN: [
    { code: "LHO-AMR", name: "Amaravati"          },
    { code: "LHO-BAN", name: "Bengaluru"          },
    { code: "LHO-BHO", name: "Bhopal"             },
    { code: "LHO-BHU", name: "Bhubaneswar"        },
    { code: "LHO-CHD", name: "Chandigarh"         },
    { code: "LHO-CHE", name: "Chennai"            },
    { code: "LHO-DEL", name: "New Delhi"          },
    { code: "LHO-GAN", name: "Ahmedabad"          },
    { code: "LHO-GUW", name: "Guwahati"           },
    { code: "LHO-HYD", name: "Hyderabad"          },
    { code: "LHO-JAI", name: "Jaipur"             },
    { code: "LHO-KOL", name: "Kolkata"            },
    { code: "LHO-LUC", name: "Lucknow"            },
    { code: "LHO-BOM", name: "Mumbai Metro"       },
    { code: "LHO-MAH", name: "Maharashtra"        },
    { code: "LHO-PAT", name: "Patna"              },
    { code: "LHO-THI", name: "Thiruvananthapuram" },
  ],
  BARB: [
    { code: "ZO-AHM", name: "Ahmedabad" }, { code: "ZO-BAN", name: "Bengaluru" },
    { code: "ZO-BHO", name: "Bhopal"    }, { code: "ZO-CHE", name: "Chennai"   },
    { code: "ZO-DEL", name: "New Delhi" }, { code: "ZO-HYD", name: "Hyderabad" },
    { code: "ZO-KOL", name: "Kolkata"   }, { code: "ZO-LUC", name: "Lucknow"   },
    { code: "ZO-MUM", name: "Mumbai"    }, { code: "ZO-PAT", name: "Patna"     },
    { code: "ZO-VAD", name: "Vadodara"  },
  ],
  UCBA: [
    { code: "ZO-BAN", name: "Bengaluru" }, { code: "ZO-CHE", name: "Chennai"   },
    { code: "ZO-DEL", name: "New Delhi" }, { code: "ZO-HYD", name: "Hyderabad" },
    { code: "ZO-KOL", name: "Kolkata"   }, { code: "ZO-MUM", name: "Mumbai"    },
  ],
  PUNB: [
    { code: "ZO-AMR", name: "Amritsar"   }, { code: "ZO-BAN", name: "Bengaluru" },
    { code: "ZO-CHD", name: "Chandigarh" }, { code: "ZO-CHE", name: "Chennai"   },
    { code: "ZO-DEL", name: "New Delhi"  }, { code: "ZO-HYD", name: "Hyderabad" },
    { code: "ZO-JAI", name: "Jaipur"     }, { code: "ZO-KOL", name: "Kolkata"   },
    { code: "ZO-LUC", name: "Lucknow"    }, { code: "ZO-MUM", name: "Mumbai"    },
    { code: "ZO-PAT", name: "Patna"      },
  ],
  CNRB: [
    { code: "CO-BAN", name: "Bengaluru" }, { code: "CO-BHO", name: "Bhopal"    },
    { code: "CO-CHE", name: "Chennai"   }, { code: "CO-DEL", name: "New Delhi" },
    { code: "CO-HYD", name: "Hyderabad" }, { code: "CO-KOL", name: "Kolkata"   },
    { code: "CO-LUC", name: "Lucknow"   }, { code: "CO-MUM", name: "Mumbai"    },
    { code: "CO-MYS", name: "Mysuru"    },
  ],
  IDIB: [
    { code: "ZO-CHE", name: "Chennai"  }, { code: "ZO-COI", name: "Coimbatore"     },
    { code: "ZO-DEL", name: "New Delhi"}, { code: "ZO-MDU", name: "Madurai"        },
    { code: "ZO-MUM", name: "Mumbai"   }, { code: "ZO-TRI", name: "Tiruchirappalli" },
  ],
  MAHB: [
    { code: "ZO-BHO", name: "Bhopal"    }, { code: "ZO-DEL", name: "New Delhi" },
    { code: "ZO-MUM", name: "Mumbai"    }, { code: "ZO-NAG", name: "Nagpur"    },
    { code: "ZO-NOI", name: "Noida"     }, { code: "ZO-PUN", name: "Pune"      },
  ],
  PSIB: [
    { code: "ZO-BAR", name: "Bareilly"  }, { code: "ZO-CHD", name: "Chandigarh" },
    { code: "ZO-DEL", name: "New Delhi" }, { code: "ZO-JAL", name: "Jalandhar"  },
    { code: "ZO-LUD", name: "Ludhiana"  }, { code: "ZO-MUM", name: "Mumbai"     },
  ],
  UBIN: [
    { code: "RO-BLN", name: "Bengaluru North" }, { code: "RO-BLS", name: "Bengaluru South" },
    { code: "RO-BHO", name: "Bhopal"          }, { code: "RO-HYD", name: "Hyderabad"       },
    { code: "RO-MUM", name: "Mumbai"          }, { code: "RO-PUN", name: "Pune"            },
  ],
};

export const getBankCircles = (ifscCode: string): CircleEntry[] => BANK_CIRCLES[ifscCode] ?? [];
