#!/bin/bash
npm install
npm run build
npm test -- --watchAll=false
