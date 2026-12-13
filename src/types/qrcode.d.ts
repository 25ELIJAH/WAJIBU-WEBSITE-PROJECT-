/** The one function of the `qrcode` package that the portal uses. */
declare module "qrcode" {
  export function toString(
    text: string,
    options: { type: "svg"; margin?: number; errorCorrectionLevel?: "L" | "M" | "Q" | "H"; color?: { dark?: string; light?: string } }
  ): Promise<string>;
}
