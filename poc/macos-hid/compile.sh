#!/bin/bash
set -e

echo "Compiling swift-hid-poc..."
swiftc main.swift -o swift-hid-poc -framework IOBluetooth -framework Foundation

echo "Done. Run with: sudo ./swift-hid-poc"
