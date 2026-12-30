import type {
  OrderStatus,
  PaymentMethod,
  ServiceProcessType,
  ServiceUnit,
} from "@/types/database";

export interface StatusStepConfig {
  key: OrderStatus;
  label: string;
  shortLabel: string;
  actionVerb: string;
  description: string;
  badgeVariant: "secondary" | "cyan" | "purple" | "warning" | "success";
}

export const ORDER_STATUS_STEPS: StatusStepConfig[] = [
  {
    key: "received",
    label: "Diterima",
    shortLabel: "Diterima",
    actionVerb: "Terima",
    description: "Cucian telah diterima oleh pihak laundry dan masuk antrean.",
    badgeVariant: "secondary",
  },
  {
    key: "washing",
    label: "Dicuci",
    shortLabel: "Dicuci",
    actionVerb: "Mulai Cuci",
    description: "Cucian sedang dalam proses pencucian dan pengeringan.",
    badgeVariant: "cyan",
  },
  {
    key: "ironing",
    label: "Disetrika",
    shortLabel: "Disetrika",
    actionVerb: "Lanjut Setrika",
    description: "Cucian sedang disetrika dan dirapikan.",
    badgeVariant: "purple",
  },
  {
    key: "folding",
    label: "Dilipat",
    shortLabel: "Dilipat",
    actionVerb: "Lanjut Lipat",
    description: "Cucian kering sedang dilipat rapi dan dikemas.",
    badgeVariant: "purple",
  },
  {
    key: "ready",
    label: "Siap Diambil",
    shortLabel: "Siap Diambil",
    actionVerb: "Siap Diambil",
    description: "Cucian sudah bersih, rapi, dan siap diambil di toko.",
    badgeVariant: "warning",
  },
  {
    key: "completed",
    label: "Selesai",
    shortLabel: "Selesai",
    actionVerb: "Selesaikan Pesanan",
    description: "Pesanan sudah selesai dan telah diambil oleh pelanggan.",
    badgeVariant: "success",
  },
];

export const ORDER_STATUS_MAP: Record<OrderStatus, StatusStepConfig> =
  ORDER_STATUS_STEPS.reduce(
    (acc, step) => {
      acc[step.key] = step;
      return acc;
    },
    {} as Record<OrderStatus, StatusStepConfig>
  );

export interface ProcessTypeConfig {
  value: ServiceProcessType;
  label: string;
  flowSummary: string;
  steps: OrderStatus[];
}

export const SERVICE_PROCESS_TYPES: ProcessTypeConfig[] = [
  {
    value: "wash_iron",
    label: "Cuci + Setrika (Komplit)",
    flowSummary: "Diterima → Dicuci → Disetrika → Siap Diambil → Selesai",
    steps: ["received", "washing", "ironing", "ready", "completed"],
  },
  {
    value: "wash_fold",
    label: "Cuci Kering Lipat (Tanpa Setrika)",
    flowSummary: "Diterima → Dicuci → Dilipat → Siap Diambil → Selesai",
    steps: ["received", "washing", "folding", "ready", "completed"],
  },
  {
    value: "wash_only",
    label: "Cuci Saja (Tanpa Setrika & Lipat)",
    flowSummary: "Diterima → Dicuci → Siap Diambil → Selesai",
    steps: ["received", "washing", "ready", "completed"],
  },
  {
    value: "iron_only",
    label: "Setrika Saja (Tanpa Cuci)",
    flowSummary: "Diterima → Disetrika → Siap Diambil → Selesai",
    steps: ["received", "ironing", "ready", "completed"],
  },
];

export const SERVICE_PROCESS_MAP: Record<
  ServiceProcessType,
  ProcessTypeConfig
> = SERVICE_PROCESS_TYPES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<ServiceProcessType, ProcessTypeConfig>
);

export function inferProcessTypeFromName(name: string): ServiceProcessType {
  const lower = name.toLowerCase();
  if (lower.includes("setrika") && !lower.includes("cuci")) {
    return "iron_only";
  }
  if (lower.includes("lipat")) {
    return "wash_fold";
  }
  if (
    lower.includes("cuci saja") ||
    (lower.includes("cuci kering") &&
      !lower.includes("setrika") &&
      !lower.includes("lipat"))
  ) {
    return "wash_only";
  }
  return "wash_iron";
}

/**
 * Menggabungkan tahapan proses dari satu atau beberapa jenis layanan dalam 1 nota
 * secara berurutan sesuai urutan kanonik pengerjaan laundry.
 */
export function computeWorkflowSteps(
  processTypes: ServiceProcessType[]
): OrderStatus[] {
  if (processTypes.length === 0) {
    return ["received", "washing", "ironing", "ready", "completed"];
  }

  const requiredSet = new Set<OrderStatus>(["received", "ready", "completed"]);

  for (const pt of processTypes) {
    const cfg = SERVICE_PROCESS_MAP[pt] ?? SERVICE_PROCESS_MAP.wash_iron;
    for (const st of cfg.steps) {
      requiredSet.add(st);
    }
  }

  const canonicalOrder: OrderStatus[] = [
    "received",
    "washing",
    "ironing",
    "folding",
    "ready",
    "completed",
  ];

  return canonicalOrder.filter((st) => requiredSet.has(st));
}

/**
 * Menentukan daftar tahapan aktif untuk suatu pesanan (mendukung fallback cerdas
 * jika pesanan dibuat sebelum kolom workflow_steps ada).
 */
export function resolveOrderWorkflowSteps(order: {
  workflow_steps?: OrderStatus[] | null;
  status?: OrderStatus;
  order_items?: Array<{ service_name: string }> | null;
}): OrderStatus[] {
  if (Array.isArray(order.workflow_steps) && order.workflow_steps.length >= 3) {
    if (
      order.status &&
      !order.workflow_steps.includes(order.status)
    ) {
      // Pastikan status saat ini tetap terwakili bila ada data transisi lama
      const canonicalOrder: OrderStatus[] = [
        "received",
        "washing",
        "ironing",
        "folding",
        "ready",
        "completed",
      ];
      const merged = new Set<OrderStatus>([
        ...order.workflow_steps,
        order.status,
      ]);
      return canonicalOrder.filter((st) => merged.has(st));
    }
    return order.workflow_steps;
  }

  if (order.order_items && order.order_items.length > 0) {
    const types = order.order_items.map((i) =>
      inferProcessTypeFromName(i.service_name)
    );
    return computeWorkflowSteps(types);
  }

  return ["received", "washing", "ironing", "ready", "completed"];
}

/**
 * Mengambil status berikutnya dan label tombol aksi sesuai workflow_steps pesanan tersebut.
 */
export function getNextWorkflowAction(
  currentStatus: OrderStatus,
  workflowSteps: OrderStatus[]
): { nextStatus: OrderStatus | null; nextActionLabel: string | null } {
  if (currentStatus === "completed") {
    return { nextStatus: null, nextActionLabel: null };
  }

  const idx = workflowSteps.indexOf(currentStatus);
  const nextStatus =
    idx >= 0 && idx < workflowSteps.length - 1
      ? workflowSteps[idx + 1]
      : null;

  if (!nextStatus) {
    return { nextStatus: null, nextActionLabel: null };
  }

  // Jika langsung dari Diterima menuju Disetrika (misal: Setrika Saja), labelnya "Mulai Setrika"
  if (currentStatus === "received" && nextStatus === "ironing") {
    return { nextStatus, nextActionLabel: "Mulai Setrika" };
  }

  return {
    nextStatus,
    nextActionLabel: ORDER_STATUS_MAP[nextStatus].actionVerb,
  };
}

export const SERVICE_UNITS: { value: ServiceUnit; label: string }[] = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "pcs", label: "Satuan (pcs)" },
  { value: "pasang", label: "Pasang" },
  { value: "meter", label: "Meter (m)" },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash (Tunai)",
  qris: "QRIS Toko",
};

export const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
