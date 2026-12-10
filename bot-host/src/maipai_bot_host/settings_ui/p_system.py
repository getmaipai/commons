# ruff: noqa: E501
# Placement: host dashboard (the locks every page shares)
"""The neutral part of the old System page: the locks the pages share. A bot keeps its own System detail pages (updates, reset, diagnostics) in its own module.

``pkgHow(pkg)`` opens a short how-to for a package that is switched off in the bot's config; ``pkgLock(need, pkg, label)`` is the lock row's data for it (draw it with ``lockedRow`` or
``gate``, ``wizard.py``); ``brainGo()`` opens the brain wizard (the Brain page when the wizard module is not on this page). Placement: host dashboard.
"""

JS = r"""
/* ---- locks the pages share (settings_ui/p_system.py): a package off, a brain not chosen ---- */
/* a package that is switched off in the bot's config: the fix opens a short how-to */
function pkgHow(pkg){return sheet({title:T('How to turn it on'),text:T('In robot.toml, set enabled = true under [packages.{name}]. Then restart the host.').replace('{name}',pkg),ok:T('Done'),cancel:T('Cancel')})}
function pkgLock(need,pkg,label){return lockFor(need,()=>pkgHow(pkg),{label})}
/* a brain that is not chosen: the fix opens the brain wizard (the Brain page when the wizard is not on this page) */
function brainGo(){if(typeof brainWizard==='function')brainWizard({after:()=>render()});else location.href='/brain'}
"""
