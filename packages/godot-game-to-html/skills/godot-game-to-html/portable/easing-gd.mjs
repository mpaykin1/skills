/* Source: https://github.com/impmja/godot-easing/blob/c89e3a3b7782cfebe172652955b31a55836afeb0/easing.gd @ c89e3a3b7782cfebe172652955b31a55836afeb0
The MIT License (MIT)

Copyright (c) 2016 Jan Schulte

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


Disclaimer for Robert Penner's Easing Equations license:

TERMS OF USE - EASING EQUATIONS

Open source under the BSD License.

Copyright © 2001 Robert Penner
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:
   * Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
   * Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
   * Neither the name of the author nor the names of contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE."""



*/
export function Linear_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return (((c*t)/d)+b);
}

export function Linear_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return (((c*t)/d)+b);
}

export function Linear_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return (((c*t)/d)+b);
}

export function Cubic_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return ((((c*t)*t)*t)+b);
}

export function Cubic_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = ((t/d)-1);
  return ((c*(((t*t)*t)+1))+b);
}

export function Cubic_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/(d/2));
  if ((t<1)) {
    return (((((c/2)*t)*t)*t)+b);
  }
  else {
    t = (t-2);
    return (((c/2)*(((t*t)*t)+2))+b);
  }
}

export function Quad_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return (((c*t)*t)+b);
}

export function Quad_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return ((((-c)*t)*(t-2))+b);
}

export function Quad_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/(d/2));
  if ((t<1)) {
    return ((((c/2)*t)*t)+b);
  }
  else {
    t = (t-1);
    return ((((-c)/2)*((t*(t-2))-1))+b);
  }
}

export function Quart_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return (((((c*t)*t)*t)*t)+b);
}

export function Quart_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = ((t/d)-1);
  return (((-c)*((((t*t)*t)*t)-1))+b);
}

export function Quart_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/(d/2));
  if ((t<1)) {
    return ((((((c/2)*t)*t)*t)*t)+b);
  }
  else {
    t = (t-2);
    return ((((-c)/2)*((((t*t)*t)*t)-2))+b);
  }
}

export function Quint_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return ((((((c*t)*t)*t)*t)*t)+b);
}

export function Quint_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = ((t/d)-1);
  return ((c*(((((t*t)*t)*t)*t)+1))+b);
}

export function Quint_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/(d/2));
  if ((t<1)) {
    return (((((((c/2)*t)*t)*t)*t)*t)+b);
  }
  else {
    t = (t-2);
    return (((c/2)*(((((t*t)*t)*t)*t)+2))+b);
  }
}

export function Sine_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return ((((-c)*Math.cos(((t/d)*(Math.PI/2))))+c)+b);
}

export function Sine_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return ((c*Math.sin(((t/d)*(Math.PI/2))))+b);
}

export function Sine_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  return ((((-c)/2)*(Math.cos(((Math.PI*t)/d))-1))+b);
}

export function Circ_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  return (((-c)*(Math.sqrt((1-(t*t)))-1))+b);
}

export function Circ_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = ((t/d)-1);
  return ((c*Math.sqrt((1-(t*t))))+b);
}

export function Circ_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/(d/2));
  if ((t<1)) {
    return ((((-c)/2)*(Math.sqrt((1-(t*t)))-1))+b);
  }
  else {
    t = (t-2);
    return (((c/2)*(Math.sqrt((1-(t*t)))+1))+b);
  }
}

export function Expo_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  if ((t===0)) {
    return b;
  }
  else {
    return ((c*Math.pow(2,(10*((t/d)-1))))+b);
  }
}

export function Expo_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  if ((t===d)) {
    return (b+c);
  }
  else {
    return ((c*((-Math.pow(2,(((-10)*t)/d)))+1))+b);
  }
}

export function Expo_easeInOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  if ((t===0)) {
    return b;
  }
  if ((t===d)) {
    return (b+c);
  }
  t = (t/(d/2));
  if ((t<1)) {
    return (((c/2)*Math.pow(2,(10*(t-1))))+b);
  }
  else {
    t = (t-1);
    return (((c/2)*((-Math.pow(2,((-10)*t)))+2))+b);
  }
}

export function Bounce_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  t = (t/d);
  if ((t<(1/2.75))) {
    return ((c*((7.5625*t)*t))+b);
  }
  else {
    if ((t<(2/2.75))) {
      t = (t-(1.5/2.75));
      return ((c*(((7.5625*t)*t)+0.75))+b);
    }
    else {
      if ((t<(2.5/2.75))) {
        t = (t-(2.25/2.75));
        return ((c*(((7.5625*t)*t)+0.9375))+b);
      }
      else {
        t = (t-(2.625/2.75));
        return ((c*(((7.5625*t)*t)+0.984375))+b);
      }
    }
  }
}

export function Elastic_easeIn(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  if ((t===0)) {
    return b;
  }
  t = (t/d);
  if ((t===1)) {
    return (b+c);
  }
  let p = (d*0.3);
  let a = c;
  let s = (p/4);
  t = (t-1);
  return ((-((a*Math.pow(2,(10*t)))*Math.sin(((((t*d)-s)*(2*Math.PI))/p))))+b);
}

export function Elastic_easeOut(t,b,c,d) {
  if (![t,b,c,d].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");
  if ((t===0)) {
    return b;
  }
  t = (t/d);
  if ((t===1)) {
    return (b+c);
  }
  let p = (d*0.4);
  let a = c;
  let s = (p/4);
  return ((((a*Math.pow(2,((-10)*t)))*Math.sin(((((t*d)-s)*(2*Math.PI))/p)))+c)+b);
}
