export class Rotator {
  private keyindex = 0;
  private modeindex = 0;

  constructor(
    private keys: string[],
    private models: string[],
    private providerName: string,
  ) {}

  public getNextKey(): string {
    if (this.keys.length === 0)
      throw new Error(`No keys for ${this.providerName}`);
    const key = this.keys[this.keyindex];
    this.keyindex = (this.keyindex + 1) % this.keys.length;
    return key;
  }

  public getModel(): string {
    if (this.models.length === 0)
      throw new Error(`No models for ${this.providerName}`);
    const model = this.models[this.modeindex];
    return model;
  }
  public shiftModelNext(): string {
    this.modeindex = (this.modeindex + 1) % this.models.length;
    return this.getModel();
  }

  public get totalKeys(): number {
    return this.keys.length;
  }
}
