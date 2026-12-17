type MaybePromise<T> = Promise<T> | T;
export interface TokenStoreDefinitions {
  clearToken: (key: string) => void;
  getKey?: () => string;
  getToken: (key: string) => MaybePromise<string | null>;
  setToken: (key: string, value: string) => void;
}
