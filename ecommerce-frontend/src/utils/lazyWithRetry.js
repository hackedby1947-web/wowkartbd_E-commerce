// 🔁 Page এর file load:
//  - load না হলে (নতুন deploy এর পরে পুরনো file নেই / network কাটা) একবার নিজে reload
//  - .preload() দিয়ে আগে থেকে file নামিয়ে রাখা যায় → click করলে সাথে সাথে খোলে
import { lazy } from "react";

const FLAG = "wk_chunk_reload";

export default function lazyWithRetry(factory) {
  let promise = null;

  const load = () => {
    if (!promise) {
      promise = factory()
        .then((mod) => {
          sessionStorage.removeItem(FLAG);
          return mod;
        })
        .catch((err) => {
          promise = null; // পরে আবার চেষ্টা করা যাবে
          // একবারই reload — বারবার loop হবে না
          if (!sessionStorage.getItem(FLAG)) {
            sessionStorage.setItem(FLAG, "1");
            window.location.reload();
            return new Promise(() => {});
          }
          throw err;
        });
    }
    return promise;
  };

  const Component = lazy(load);
  Component.preload = () => load().catch(() => {});
  return Component;
}
