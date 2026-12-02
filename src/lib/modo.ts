export function demonstracaoPermitida(supabaseConfigurado: boolean, ambiente = process.env.NODE_ENV): boolean {
  return !supabaseConfigurado && ambiente !== "production";
}
