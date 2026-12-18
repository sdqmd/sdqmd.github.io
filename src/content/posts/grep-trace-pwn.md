---
title: "grep, trace, pwn: an introduction to source-to-sink code auditing"
description: "Notes from my talk on finding vulnerabilities by reading code: find the dangerous functions, trace their inputs back, then prove it."
date: 2026-12-18
tags: [fundamentals, code-auditing]
---

These are my notes from my talk **grep, trace, pwn: Source-to-Sink in 10 Minutes**, which I gave
on 20 November 2026 at
[cyber673's Hack The Box Meetup #6: Mini-Conference](https://cyber673.com/events/b9beeea1-6a73-412c-a994-ee8985ab94d2-hack-the-box-meetup-6-mini-conference)
in Brunei. It's an introduction to finding vulnerabilities by reading source code. If you've
never audited code before, this is written for you.

The short version: hacking isn't magic. Most source code auditing comes down to three verbs.

1. **grep** for dangerous functions
2. **trace** their arguments back to where an attacker can control them
3. **pwn**: build an input that survives the path and proves the bug

Everything below has a hands-on lab: a tiny, deliberately vulnerable Flask app with five
planted bugs and one decoy. It's in the
[grep-trace-pwn repo](https://github.com/sdqmd/grep-trace-pwn), with a step-by-step guide.

## three words to learn first

**Source**: where attacker-controlled data enters the program. In a web app that's mostly the
request: query parameters, form fields, JSON bodies, headers, cookies, uploaded files. Less
obvious sources include values read back from a database and responses from other services.

**Sink**: a function that *interprets* its argument instead of just storing it. It treats the
argument as code, a shell command, a SQL query, a file path, a URL, or a template. Examples in
Python: `eval`, `subprocess.run(..., shell=True)`, `cursor.execute`, `open`,
`render_template_string`, `requests.get`.

**Sanitizer**: anything between the source and the sink that makes the data safe for *that
particular sink*. Converting to an integer, a parameterised SQL query, an allowlist of hosts.

A vulnerability is a path from a source to a sink with no matching sanitizer on the way.

> The sanitizer has to match the sink. HTML-escaping a string before it goes into a SQL query
> does nothing for SQL injection.

## why start at the sinks?

A real codebase can be hundreds of thousands of lines. You can't read it all, and you don't
need to. Sources are everywhere, but dangerous sinks are a short, finite list. So you work
backwards: find the few places where data becomes dangerous, then ask where that data came
from.

## 1. grep: find the sinks

One search covers most of the dangerous functions in a Python codebase:

```bash
grep -rnE "eval\(|exec\(|os\.system|subprocess\.|\.execute\(|open\(|pickle\.loads|render_template_string\(|requests\.(get|post)|redirect\(" --include="*.py" .
```

Every hit is a question: **where does this argument come from?**

You'll often find the sink isn't in the route handler at all. A route calls a helper, the
helper calls the sink. Developers rename dangerous things, so grep for the wrappers too, such
as functions named `run_cmd`, `query` or `read_file`. Between the two searches you have a rough
call graph without reading the whole codebase.

## 2. trace: follow the argument back

Here's one path from the lab, starting at a sink in `db.py`:

```python
cur.execute(sql)          # sink: where does sql come from?
```

One step up, in the same file:

```python
def get_user(uid):
    sql = "SELECT ... WHERE id = " + uid      # sql is built from uid: where does uid come from?
```

Who calls `get_user`? The route in `app.py`:

```python
@app.route("/user")
def user():
    uid = request.args.get("id", "1")        # SOURCE: the attacker controls uid
    return jsonify(get_user(uid))
```

The full path: `request.args["id"]` → `uid` → `get_user(uid)` → `sql` → `cur.execute(sql)`.

Is there a sanitizer anywhere along it? No integer conversion, no parameterised query, no
allowlist. That makes it a **candidate**. Not a bug yet: a candidate.

You don't need an IDE for this. At each step, grep for the name you're holding, read the line
that produced it, and you're now holding a new name. Stop when you reach the request.

### the decoy

The lab has a second route, `/order`, that looks identical: same string building, same sink.
But its route does this:

```python
return jsonify(get_order(int(oid)))
```

`int()` is a sanitizer. A payload that isn't a number throws an error before it reaches the
sink, so this path is **not exploitable**. Learning to spot decoys like this is half the skill;
otherwise you'll report bugs that aren't there.

## 3. pwn: prove it

A traced path is still only a candidate. It becomes a bug when an input survives every step
and does something at the sink. In real audits, many candidates fail here, and that's normal.

Start with a harmless probe, then escalate. For the SQL injection above, a single quote is
enough to see whether your input reaches the query:

```bash
curl -s "http://127.0.0.1:5000/user?id=1'"
```

A server error means the quote broke the SQL. Now you can try to extract data with a `UNION`
query. Against the decoy, the same probe just fails at `int()`. From the outside, that's what
a sanitizer looks like: an error or a clean answer, never your payload.

The lab has the same exercise for command injection, path traversal, template injection
(SSTI) and server-side request forgery (SSRF).

## fix at the sink

Once you've found a bug, where should the fix go? You could convert `uid` to an integer in the
route, like the decoy does. That works, but every *future* caller of `get_user` has to remember
to do it too.

Fixing it at the sink protects every caller at once:

```python
def get_user(uid):
    sql = "SELECT id, username, email FROM users WHERE id = ?"
    return {"sql": sql, "rows": _query(sql, (uid,))}
```

A parameterised query means the database treats `uid` as data, never as SQL. The same idea
applies to the other bug classes: pass command arguments as a list instead of a shell string,
check that a resolved file path stays inside the folder you expect, and allowlist the schemes
and hosts a server may fetch.

## let tools do the grep and trace

What you just did by hand is called **taint analysis**, and tools like
[Semgrep](https://semgrep.dev) and CodeQL automate it. The lab includes two Semgrep rules, and
the lesson from them matters more than the tools themselves:

- With only the standard dangerous functions as sinks, Semgrep finds **two** of the five bugs.
  Its free taint tracking doesn't follow data into functions in other files.
- Tell it that the wrappers (`get_user`, `run_cmd`, ...) are sinks too, and it finds **all
  five**, and skips the decoy because `int()` is declared a sanitizer.

**Tools are only as good as your sink list.** Grepping for wrappers yourself is how you teach
the tool. And whatever finds the candidates (a tool, an AI model or you), proving them is still
your job.

## your homework

1. Run the lab and work through the
   [guide](https://github.com/sdqmd/grep-trace-pwn/blob/main/GUIDE.md). Only run it in Docker,
   bound to `127.0.0.1`: it's deliberately full of remote code execution bugs.
2. Fix one bug at the sink, rerun the lab's checker, and watch that row flip from PASS to FAIL.
3. Take the grep one-liner to a codebase you already know. For every hit, ask where the
   argument comes from. Write down the ones you can't answer in a minute. That's where you
   start.

The full cheatsheet of sources, sinks and sanitizers, including the C equivalents (`strcpy`,
`sprintf`, `memcpy` with a user-supplied length), is in
[SINKS.md](https://github.com/sdqmd/grep-trace-pwn/blob/main/SINKS.md).

```console
sdqmd@lab:~$ grep | trace | pwn
```
