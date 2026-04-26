#!/usr/bin/env node
import { createCLI } from './index';

const program = createCLI();
program.parse(process.argv);
