class A {
  accessor f = async () => this;
  static accessor g = async () => this.name;
  accessor #h = async () => this;
}
