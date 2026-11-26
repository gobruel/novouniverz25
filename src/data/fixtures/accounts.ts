/**
 * Contas fictícias para simular cadastro e login (sem conta real).
 * Usam o domínio reservado .test. A senha é só um valor de teste.
 */
export interface MockAccount {
  email: string;
  password: string;
  userId: string;
}

export const mockAccounts: MockAccount[] = [
  { email: "gabriel@univer25.test", password: "senha-teste-1", userId: "u-gabriel" },
  { email: "solange@univer25.test", password: "senha-teste-1", userId: "u-solange" },
];

/** Qualquer fluxo com este e-mail simula falha de conexão. */
export const OFFLINE_EMAIL = "offline@univer25.test";

/** Tempo de espera simulado, para mostrar o carregamento. */
export const MOCK_LATENCY_MS = 900;
