declare module 'qrcode-terminal/vendor/QRCode' {
  export default class QRCode {
    constructor(version: number, errorCorrectionLevel: number);
    addData(text: string): void;
    make(): void;
    getModuleCount(): number;
    isDark(row: number, column: number): boolean;
  }
}
