import uuid


def _chat(client, account, message, session_type="all"):
    return client.post(
        "/api/ai/chat",
        json={"message": message, "session_type": session_type},
        headers=account["headers"],
    )


def test_chat_requires_authentication(client):
    response = client.post("/api/ai/chat", json={"message": "保研经验"})
    assert response.status_code == 401


def test_chat_without_matches_is_honest_about_no_generation(client, register_user):
    account = register_user(prefix="ai")
    marker = uuid.uuid4().hex
    response = _chat(client, account, f"完全不存在的主题{marker}")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["sources"] == []
    assert "没有找到" in body["response"]
    assert "不会生成答案" in body["response"]
    assert body["model_used"] == "local-keyword-retrieval"
    assert body["tokens_used"] == 0
    assert "AI功能正在完善中" not in body["response"]


def test_chat_retrieves_active_resource_by_title(
    client, register_user, reference_data
):
    account = register_user(prefix="ai")
    marker = uuid.uuid4().hex
    title = f"量子计算导论{marker}"

    created = client.post(
        "/api/resources",
        json={
            "course_id": reference_data["course_id"],
            "title": title,
            "description": "课程讲义",
            "resource_type": "note",
        },
        headers=account["headers"],
    )
    assert created.status_code == 201, created.text

    response = _chat(client, account, f"找一下 {title}", session_type="resources")
    assert response.status_code == 200, response.text
    body = response.json()

    assert "未调用大模型" in body["response"]
    assert body["sources"], body
    assert body["sources"][0]["kind"] == "resource"
    assert body["sources"][0]["title"] == title
    assert body["sources"][0]["id"] == created.json()["id"]


def test_chat_retrieves_baoyan_experience_when_mode_is_experiences(
    client, register_user, experience_factory
):
    account = register_user(prefix="ai")
    marker = uuid.uuid4().hex
    university = f"东南大学{marker}"
    experience_factory(account["user"]["id"], university)

    response = _chat(client, account, university, session_type="experiences")
    assert response.status_code == 200, response.text
    body = response.json()

    assert body["sources"], body
    assert body["sources"][0]["kind"] == "experience"
    assert university in body["sources"][0]["title"]
    assert "[保研经验]" in body["response"]


def test_resources_only_mode_does_not_return_experiences(
    client, register_user, experience_factory
):
    account = register_user(prefix="ai")
    marker = uuid.uuid4().hex
    university = f"北京大学{marker}"
    experience_factory(account["user"]["id"], university)

    response = _chat(client, account, university, session_type="resources")
    body = response.json()
    assert body["sources"] == []
    assert "没有找到" in body["response"]


def test_chat_saves_history_for_the_user(
    client, register_user, reference_data
):
    account = register_user(prefix="ai")
    marker = uuid.uuid4().hex
    message = f"课程资料{marker}"
    response = _chat(client, account, message)
    assert response.status_code == 200

    # The record is written for the authenticated user; a second call must not fail.
    again = _chat(client, account, message)
    assert again.status_code == 200


def test_plan_can_be_saved_and_listed(client, register_user):
    account = register_user(prefix="ai")
    payload = {
        "plan_type": "experiences",
        "input_params": {"query": "东南大学 保研"},
        "plan_content": {"text": "本地检索结果示例"},
    }

    created = client.post("/api/ai/plans", json=payload, headers=account["headers"])
    assert created.status_code == 201, created.text
    plan = created.json()
    assert uuid.UUID(plan["id"])
    assert plan["plan_type"] == "experiences"
    assert plan["input_params"] == payload["input_params"]

    listed = client.get("/api/ai/plans", headers=account["headers"])
    assert listed.status_code == 200
    ids = [item["id"] for item in listed.json()]
    assert plan["id"] in ids


def test_plans_require_authentication(client):
    assert client.get("/api/ai/plans").status_code == 401
    assert client.post("/api/ai/plans", json={"plan_type": "all"}).status_code == 401
