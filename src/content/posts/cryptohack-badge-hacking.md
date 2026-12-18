---
title: "Cryptohack badge hacking at DEF CON 34"
description: "Running introductory badge hacking workshops at the Cryptocurrency Village, the talk, and the free handbook that goes with the badge."
date: 2026-12-18
tags: [hardware, badge-hacking, fundamentals]
---

At DEF CON 34 in Las Vegas (6–9 August 2026), I volunteered with the
[Cryptocurrency Village](https://www.cryptocurrencyvillage.cc/) to run introductory workshops on
**badge hacking**. Visitors to the village were handed a **Cryptohack badge**, a small
electronic board, and the workshops showed them how to take it from "a gadget on a lanyard" to
something they could program, take apart and attack.

Alongside the workshops, Do Truong Giang and I gave a talk on the badge on DEF CON's Creator
Stage, and Giang and I wrote a free companion book, **The Cryptohack Handbook**,
so attendees could keep going after the session ended.

This post is an introduction to all three: the badge, the talk and the book. If you've never
done hardware hacking before, a conference badge is one of the best ways to start.

## what's on the badge

The Cryptohack badge is built around an **ESP32-C3**, a cheap and widely used microcontroller
with WiFi and Bluetooth Low Energy. Around it sit:

- **LEDs** and **buttons**, some wired directly and some read through an I²C expander (a
  PCF8574)
- a **display**
- an **NFC tag** chip (NT3H1101), the same technology as contactless cards
- an **infrared** transmitter and receiver
- an **SPI EEPROM** for storing data
- an **ATECC608B secure element**, a tamper-resistant chip for keeping secrets

Fully assembled, those pieces are the makings of a **cryptocurrency hardware wallet**: a device
whose whole job is to keep private keys away from the computer it's plugged into. That's what
makes it interesting to attack.

The hardware design derives from the HIP Badge project by Michael Schloh (MSvB) and others.

## the talk

<div class="video">
  <iframe
    src="https://www.youtube-nocookie.com/embed/8V5JYpMzEpo"
    title="DEF CON 34: Cryptohack Badge Hacking"
    loading="lazy"
    allow="encrypted-media; picture-in-picture"
    allowfullscreen></iframe>
</div>

## the handbook

[**The Cryptohack Handbook**](https://www.cryptocurrencyvillage.cc/chackhandbook-2026.pdf) is a
free, hands-on guide to the badge, from first flash to hardware wallet. Giang and I wrote it, and
it's published by Cryptocurrency Advocate under a Creative Commons licence (CC BY-SA 4.0), so
you're free to use and share it.

It comes in two parts:

- **Part I, Building the Badge** (which I wrote): fourteen short chapters, each a small,
  self-contained project. You start with nothing but the board and a USB cable, and finish able
  to drive every peripheral on it, ending with a badge dashboard that pulls them together.
- **Part II, The Wallet** (written by Giang): the companion app and the official wallet
  firmware. Together they sign Bitcoin, Ethereum, Solana and Monero transactions, with keys
  guarded behind on-device confirmation. The design splits the secret in two: the secure
  element holds some keys, and the seed lives in flash only in encrypted form, so neither half
  is enough on its own.

You don't need prior embedded experience, but you should be comfortable reading C, using a
command line and following step-by-step instructions. You'll need the badge, a computer
(macOS, Linux or Windows) and a USB-C cable that carries data, not just charge.

> **A note on safety.** The wallet firmware is experimental, and the book says plainly that
> parts of it are unfinished and unaudited. Use testnet coins. Don't put real cryptocurrency on
> the badge.

## what I'd tell a beginner

- **Look before you code.** Chip markings and datasheets tell you more about a board than any
  amount of guessing.
- **Change one thing at a time.** Each peripheral is its own small project. When something
  breaks, you know where.
- **Learn the low-level way.** The book uses plain C and ESP-IDF rather than Arduino or
  MicroPython because higher-level layers hide exactly the hardware details you're trying to
  learn.
- **Expect it to fight back.** A badge built at a conference is a real, unfinished product.
  Working through its rough edges is half the education.
