"""The word budget of the settings page (``settings_ui.budget.check_budget``): rows per page, words, label and help length, rows that show a value."""

from __future__ import annotations

from maipai_bot_host import i18n
from maipai_bot_host.settings_ui import budget
from maipai_bot_host.settings_ui.budget import check_budget, detail_problems, detail_texts, front_problems, page_body
from maipai_bot_host.settings_ui.table import SettingsTable


def _js(ids, call="vrow(T('{label}'),'info','one',()=>1,T('Off'))") -> str:
    rows = [f" {{id:'{i}',page:'a',label:'L',words:'x',row:c=>{call.format(label=i)}}}," for i in ids]
    return "\n".join(["const SET=[", *rows, "];"])


def _table(rows, controls=None, **spec) -> SettingsTable:
    controls = controls if controls is not None else [f"Row {i}" for i, _ in enumerate(rows)]
    return SettingsTable(front={"a": {"title": "Page", "help": "", "rows": list(rows), "controls": controls, **spec}})


def test_a_page_inside_its_budget_passes():
    ids = ["r1", "r2", "r3"]
    assert check_budget(_table(ids), _js(ids)) == []


def test_a_page_with_eight_rows_is_flagged():
    ids = [f"r{i}" for i in range(8)]
    problems = check_budget(_table(ids), _js(ids))
    assert problems == ["a: 8 rows (at most 7). Move the rare ones behind Advanced."]


def test_a_label_of_four_words_is_flagged_and_three_words_pass():
    ids = ["r1", "r2"]
    problems = check_budget(_table(ids, ["Three word label", "One two three four"]), _js(ids))
    assert len(problems) == 1 and "'One two three four' is 4 words (use 1 to 3)" in problems[0]
    assert check_budget(_table(["r1"], ["Three word label"]), _js(["r1"])) == []


def test_eight_rows_and_a_long_label_are_both_reported():
    ids = [f"r{i}" for i in range(8)]
    controls = ["Too many words here"] + [f"Row {i}" for i in range(7)]
    problems = check_budget(_table(ids, controls), _js(ids))
    assert any(p.startswith("a: 8 rows") for p in problems) and any("4 words" in p for p in problems)


def test_help_words_and_page_words_are_capped():
    ids = ["r1"]
    long_help = " ".join(["word"] * 13)
    assert any("help line is 13 words (at most 12)" in p for p in check_budget(_table(ids, help=long_help), _js(ids)))
    assert check_budget(_table(ids, help=" ".join(["word"] * 12)), _js(ids)) == []
    wordy = check_budget(_table(ids, text=[" ".join(["w"] * 61)]), _js(ids))
    assert any("words (at most 60)" in p for p in wordy)


def test_label_count_must_match_rows_and_jargon_is_reported():
    ids = ["r1", "r2"]
    assert any("2 rows but 1 control labels" in p for p in check_budget(_table(ids, ["One"]), _js(ids)))
    problems = check_budget(_table(["r1"], ["Paste token"]), _js(["r1"]))
    assert any("'token' is jargon" in p for p in problems)


def test_a_row_without_a_script_entry_is_reported():
    problems = check_budget(_table(["r1", "ghost"]), _js(["r1"]))
    assert problems == ["a: 'ghost' has no row in the page script. Add SET.push({id:'ghost', ...}) in a page module."]


def test_a_front_row_must_show_a_value_with_a_plain_fallback():
    front = {"a": {"rows": ["r1", "r2", "r3", "r4"], "controls": ["One", "Two", "Three", "Four"]}}
    source = "\n".join(
        [
            " {id:'r1',page:'a',label:'One',words:'x',row:c=>vrow(T('One'),'i',c.v.x,()=>1)},",
            " {id:'r2',page:'a',label:'Two',words:'x',row:c=>rowEl({label:T('Two')})},",
            " {id:'r3',page:'a',label:'Three',words:'x',row:c=>vrow(T('Three'),'i',c.v.x,()=>go(1,2),T('Not set'))},",
            " {id:'r4',page:'a',label:'Four',words:'x',row:c=>rowEl({label:T('Four'),icon:'i',go:()=>1})},",
            "];",
        ]
    )
    problems = front_problems(front, source)
    assert len(problems) == 2 and "'r1' has no plain fallback" in problems[0] and "'r2' shows no value" in problems[1]


def test_a_value_read_inside_a_ternary_or_an_or_counts_as_a_fallback():
    front = {"a": {"rows": ["r1", "r2", "r3"], "controls": ["One", "Two", "Three"]}}
    source = (
        _js(["r1"], "vrow(T('One'),'i',c.x.p?c.x.p.status:'',()=>1)")
        + _js(["r2"], "vrow(T('Two'),'i',c.x.p||'',()=>1)")
        + _js(["r3"], "vrow(T('Three'),'i','',()=>nav('a','b'))")
    )
    assert front_problems(front, source) == []


def test_the_row_entry_is_read_through_strings_comments_and_nested_braces():
    source = (
        "/* a bot's own note with an apostrophe and a brace { */\n"
        " {id:'r1',page:'a',label:'One',row:c=>{const t=\"}\";return vrow(T('One'),'i',c.x.v,()=>{go(1)},T('Off'))}},\n"
        " {id:'r2',page:'a',label:'Two',row:c=>rowEl({label:T('Two')})}\n"
    )
    assert budget.set_entry(source, "r1").endswith("T('Off'))}}")
    assert front_problems({"a": {"rows": ["r1"], "controls": ["One"]}}, source) == []
    assert "shows no value" in front_problems({"a": {"rows": ["r2"], "controls": ["Two"]}}, source)[0]


def test_a_page_the_bot_draws_counts_its_own_rows():
    front = {"a": {"rows": ["r1", "r2"], "controls": ["One", "Two"]}}
    source = "\n".join(
        [
            " {id:'r1',page:'a',label:'One',row:c=>vrow(T('One'),'i','x',()=>1)},",
            " {id:'r2',page:'a',label:'Two',row:c=>swRow(T('Two'),true,()=>1)},",
            "];",
            "const PAGE2={",
            " async a(v){add(v,rowEl({label:'one'}),rowEl({label:'two'}),rowEl({label:'three'}),rowEl({label:'four'}),rowEl({label:'five'}),rowEl({label:'six'}))},",
            " b:v=>1",
            "};",
        ]
    )
    assert page_body(source, "a").count("rowEl(") == 6
    problems = front_problems(front, source)
    assert len(problems) == 1 and problems[0].startswith("a: 8 rows") and "Advanced" in problems[0]
    short = source.replace("rowEl({label:'three'}),rowEl({label:'four'}),rowEl({label:'five'}),rowEl({label:'six'})", "")
    assert front_problems(front, short) == []
    assert page_body("PAGE2.a=v=>aiPaths(v);\nconst x=1;", "a").strip() == "v=>aiPaths(v)"


def _grouped(groups, rows=None):
    ids = rows if rows is not None else [i for _t, g in groups for i in g]
    spec = {"grouped": True, "rows": ids, "controls": ["Row"] * len(ids), "groups": groups}
    source = "\n".join([f" {{id:'{i}',page:'a',label:'Row',words:'x',row:c=>swRow(T('Row'),true,()=>1)}}," for i in ids] + ["];"])
    return {"a": spec}, source


def test_a_grouped_page_may_hold_twelve_rows_in_three_groups_of_at_most_seven():
    front, source = _grouped([["One", ["a1", "a2", "a3", "a4", "a5"]], ["Two", ["b1", "b2", "b3", "b4"]], ["Three", ["c1", "c2", "c3"]]])
    assert front_problems(front, source) == []


def test_a_grouped_page_with_a_fourth_group_a_group_of_eight_or_a_loose_row_is_reported():
    front, source = _grouped([["One", ["a1"]], ["Two", ["b1"]], ["Three", ["c1"]], ["Four", ["d1"]]])
    assert any("4 groups" in p for p in front_problems(front, source))
    front, source = _grouped([["One", [f"a{i}" for i in range(8)]]])
    assert any("has 8 rows" in p for p in front_problems(front, source))
    front, source = _grouped([["One", ["a1"]]], rows=["a1", "a2"])
    assert any("exactly one group" in p for p in front_problems(front, source))


SAMPLE = """
DETAIL['more/one']=async v=>{add(v,...detailHead(T('One'),'more'));
 add(v,h('p',{class:'sub'},T('Say it short.')),grp(null,rowEl({label:T('Plain label'),go:()=>1}),swRow(T('Switch label'),on,fn,{help:T('help.key')})))};
function helper(){return T('Not in a page')}
DETAIL['more/two']=async v=>{
 add(v,rowEl({label:'Quoted label here',value:'x'}),sgRow(T('A long label with many words'),[],0,f),h('div',{class:'ok2'},T('A banner.')),offBanner(T('An offline banner.')))};
"""
ENGLISH = {"help.key": "A short help line.", "settings.ui.Switch label": "Switch label"}


def test_labels_and_help_are_read_per_page_and_helpers_are_left_out():
    pages = detail_texts(SAMPLE, ENGLISH)
    assert set(pages) == {"more/one", "more/two"}
    assert sorted(pages["more/one"]) == sorted(
        [("label", "Plain label"), ("label", "Switch label"), ("help", "A short help line."), ("help", "Say it short.")]
    )
    assert ("label", "Quoted label here") in pages["more/two"] and ("label", "A long label with many words") in pages["more/two"]
    assert ("help", "A banner.") in pages["more/two"] and ("help", "An offline banner.") in pages["more/two"]
    assert all("Not in a page" not in t for page in pages.values() for _, t in page)


def test_a_long_label_a_long_help_line_and_jargon_are_each_reported_with_the_page_name():
    pages = {
        "more/x": [
            ("label", "One two three four five"),
            ("help", " ".join(["word"] * 15)),
            ("help", "Paste the token here."),
            ("label", "Fine label"),
            ("help", "A line of ten words is fine."),
        ]
    }
    problems = detail_problems(pages)
    assert len(problems) == 3 and all(p.startswith("more/x: ") for p in problems)
    assert "5 words" in problems[0] and "15 words" in problems[1] and "token" in problems[2]
    assert detail_problems({"more/x": [("label", "")]})


def test_check_budget_reads_the_detail_pages_of_the_script():
    js = _js(["r1"]) + "\nDETAIL['a/deep']=async v=>{add(v,rowEl({label:'One two three four five',value:'x'}))};"
    problems = check_budget(_table(["r1"]), js)
    assert problems == ["a/deep: label 'One two three four five' is 5 words (use 1 to 4)."]


def test_the_shipped_shared_pages_are_inside_the_detail_budget():
    from maipai_bot_host import identity, seams, settings_ui

    old = identity._current
    identity.configure(identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="DEMO_PORT"))
    try:
        table = SettingsTable(
            front={"ai": {"title": "AI", "rows": [], "controls": []}},
            page_modules=settings_ui.shared("web_search", "interpreter", "language_coach"),
        )
        seams.set_settings_table(table)
        js = settings_ui.assemble(table)[1]
        pages = detail_texts(js, i18n.CATALOG["en"])
        assert {"ai/web-search", "ai/interpreter", "ai/language-coach"} <= set(pages) and all(
            pages[p] for p in ("ai/web-search", "ai/interpreter", "ai/language-coach")
        )
        # the web-search privacy notice is one 30-word sentence the page keeps whole on purpose; it is the only long line the shared pages carry
        assert [p for p in detail_problems(pages) if not p.startswith("ai/web-search: help 'Sends what you ask")] == []
    finally:
        identity._current = old
        seams.set_settings_table(None)
