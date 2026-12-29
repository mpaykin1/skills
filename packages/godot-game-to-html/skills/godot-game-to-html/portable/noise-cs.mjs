/* Source: https://github.com/Auburn/FastNoiseLite/blob/785f37a9ad76e283586a379675085f2063ae03f7/CSharp/FastNoiseLite.cs @ 785f37a9ad76e283586a379675085f2063ae03f7
MIT License

Copyright(c) 2020 Jordan Peck (jordan.me2@gmail.com)
Copyright(c) 2020 Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
export function NoiseLerp(a,b,t) {
  if (![a,b,t].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  a = Math.fround(a);
  b = Math.fround(b);
  t = Math.fround(t);
  return Math.fround(Math.fround((a+Math.fround((t*Math.fround((b-a)))))));
}

export function NoiseHermite(t) {
  if (![t].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = Math.fround(t);
  return Math.fround(Math.fround((Math.fround((t*t))*Math.fround((3-Math.fround((2*t)))))));
}

export function NoiseQuintic(t) {
  if (![t].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = Math.fround(t);
  return Math.fround(Math.fround((Math.fround((Math.fround((t*t))*t))*Math.fround((Math.fround((t*Math.fround((Math.fround((t*6))-15))))+10)))));
}

export function NoiseCubicLerp(a,b,c,d,t) {
  if (![a,b,c,d,t].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  a = Math.fround(a);
  b = Math.fround(b);
  c = Math.fround(c);
  d = Math.fround(d);
  t = Math.fround(t);
  let p = Math.fround(Math.fround((Math.fround((d-c))-Math.fround((a-b)))));
  return Math.fround(Math.fround((Math.fround((Math.fround((Math.fround((Math.fround((Math.fround((t*t))*t))*p))+Math.fround((Math.fround((t*t))*Math.fround((Math.fround((a-b))-p))))))+Math.fround((t*Math.fround((c-a))))))+b)));
}
