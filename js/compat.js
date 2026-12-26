// Compatibility for older Chromium-based embedded browsers.
if (!Object.hasOwn) Object.hasOwn = function(obj,key){return Object.prototype.hasOwnProperty.call(obj,key)};
if (!Array.prototype.at) Object.defineProperty(Array.prototype,'at',{value:function(index){let i=Math.trunc(Number(index)||0);if(i<0)i+=this.length;return i>=0&&i<this.length?this[i]:undefined},configurable:true,writable:true});
