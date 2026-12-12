#!/bin/sh
set -eu
rustc --edition 2021 --test src/lib.rs -o /tmp/ting-tests
/tmp/ting-tests
rustc --edition 2021 --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=z -C panic=abort -C strip=symbols -C linker="${WASM_LD:-rust-lld}" src/lib.rs -o web/course.wasm
