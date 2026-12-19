// These need parens to keep `!` on the same line
(x // c
)!;
(f // c
)!();
(x // c
)!.a;
(f // c
)!(1);
(x // c
)![0];
(x // c
)!`a`;
const v = (f // c
)!(1);
(x /* a
 b */)!;
(f /* a
 b */)!(1);
function g() {
  return (x // c
  )!;
}

// These do not need parens
(x /* c */)!;
(x /* c */
)!;
