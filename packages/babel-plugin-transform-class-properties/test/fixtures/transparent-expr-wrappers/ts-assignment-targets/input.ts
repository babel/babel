class C {
  #x: any;
  #tag: any;
  m() {
    this.#x!++;
    (this.#x as any) = 1;
    this.#x! += 1;
    this.#x! ??= 1;
    [this.#x!] = [1];
    for (this.#x! of [1]);
    this.#tag!``;
  }
}
