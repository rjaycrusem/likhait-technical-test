export type DataResource = "expenses" | "categories";

export const DATA_REFRESH_INTERVAL_MS = 3000;

const STORAGE_KEY = "expense-system:data-changed";

interface DataChangeMessage {
  resource: DataResource;
  changedAt: number;
  nonce: string;
}

export function publishDataChange(resource: DataResource) {
  const message: DataChangeMessage = {
    resource,
    changedAt: Date.now(),
    nonce: Math.random().toString(36).slice(2),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
  } catch (error) {
    // Polling still synchronizes data when storage is unavailable.
    console.warn("Cross-tab data notification was unavailable:", error);
  }
}

export function subscribeToDataChanges(
  listener: (resource: DataResource) => void,
) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;

    try {
      const message = JSON.parse(event.newValue) as Partial<DataChangeMessage>;
      if (message.resource === "expenses" || message.resource === "categories") {
        listener(message.resource);
      }
    } catch (error) {
      console.warn("Cross-tab data notification could not be read:", error);
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}
