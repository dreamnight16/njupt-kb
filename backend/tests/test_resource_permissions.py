import uuid


def _create_resource(client, account, reference_data, title="数据结构期末试卷"):
    response = client.post(
        "/api/resources",
        json={
            "course_id": reference_data["course_id"],
            "title": title,
            "description": "测试资源",
            "resource_type": "exam",
            "year": 2025,
            "semester_season": "fall",
        },
        headers=account["headers"],
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_create_requires_authentication(client, reference_data):
    response = client.post(
        "/api/resources",
        json={
            "course_id": reference_data["course_id"],
            "title": "未认证资源",
            "resource_type": "note",
        },
    )
    assert response.status_code == 401


def test_owner_can_create_and_awarded_points(client, register_user, reference_data):
    account = register_user()
    resource = _create_resource(client, account, reference_data)

    assert resource["uploader_id"] == account["user"]["id"]
    assert resource["status"] == "active"
    assert uuid.UUID(resource["course_id"]) == uuid.UUID(reference_data["course_id"])

    me = client.get("/api/auth/me", headers=account["headers"])
    assert me.status_code == 200
    assert me.json()["points"] == 110


def test_non_owner_cannot_update_or_delete(client, register_user, reference_data):
    owner = register_user(prefix="owner")
    stranger = register_user(prefix="stranger")
    resource = _create_resource(client, owner, reference_data, title="原始标题")

    update = client.put(
        f"/api/resources/{resource['id']}",
        json={"title": "被篡改的标题"},
        headers=stranger["headers"],
    )
    assert update.status_code == 403, update.text
    assert update.json()["detail"] == "Not authorized"

    delete = client.delete(
        f"/api/resources/{resource['id']}",
        headers=stranger["headers"],
    )
    assert delete.status_code == 403, delete.text
    assert delete.json()["detail"] == "Not authorized"

    detail = client.get(f"/api/resources/{resource['id']}")
    assert detail.status_code == 200
    assert detail.json()["title"] == "原始标题"
    assert detail.json()["status"] == "active"


def test_owner_can_update_and_delete(client, register_user, reference_data):
    owner = register_user(prefix="owner")
    resource = _create_resource(client, owner, reference_data, title="待更新")

    update = client.put(
        f"/api/resources/{resource['id']}",
        json={"title": "更新后的标题"},
        headers=owner["headers"],
    )
    assert update.status_code == 200, update.text
    assert update.json()["title"] == "更新后的标题"

    delete = client.delete(
        f"/api/resources/{resource['id']}",
        headers=owner["headers"],
    )
    assert delete.status_code == 200
    assert delete.json() == {"message": "Resource deleted"}

    detail = client.get(f"/api/resources/{resource['id']}")
    assert detail.status_code == 404


def test_admin_can_update_and_delete_any_resource(
    client, register_user, reference_data, update_user
):
    owner = register_user(prefix="owner")
    admin = register_user(prefix="admin")
    update_user(admin["user"]["id"], role="admin")

    resource = _create_resource(client, owner, reference_data, title="管理员目标")

    update = client.put(
        f"/api/resources/{resource['id']}",
        json={"title": "管理员修改"},
        headers=admin["headers"],
    )
    assert update.status_code == 200, update.text
    assert update.json()["title"] == "管理员修改"

    delete = client.delete(
        f"/api/resources/{resource['id']}",
        headers=admin["headers"],
    )
    assert delete.status_code == 200


def test_download_costs_two_points_and_rewards_uploader(
    client, register_user, reference_data, update_user
):
    uploader = register_user(prefix="uploader")
    downloader = register_user(prefix="downloader")
    update_user(downloader["user"]["id"], points=10)

    resource = _create_resource(client, uploader, reference_data)

    response = client.post(
        f"/api/resources/{resource['id']}/download",
        headers=downloader["headers"],
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["points_deducted"] == 2
    assert body["remaining_points"] == 8

    downloader_me = client.get("/api/auth/me", headers=downloader["headers"])
    assert downloader_me.json()["points"] == 8

    uploader_me = client.get("/api/auth/me", headers=uploader["headers"])
    assert uploader_me.json()["points"] == 111

    detail = client.get(f"/api/resources/{resource['id']}")
    assert detail.json()["download_count"] == 1


def test_download_rejected_when_points_insufficient(
    client, register_user, reference_data, update_user
):
    uploader = register_user(prefix="uploader")
    downloader = register_user(prefix="downloader")
    update_user(downloader["user"]["id"], points=1)

    resource = _create_resource(client, uploader, reference_data)

    response = client.post(
        f"/api/resources/{resource['id']}/download",
        headers=downloader["headers"],
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Insufficient points"

    downloader_me = client.get("/api/auth/me", headers=downloader["headers"])
    assert downloader_me.json()["points"] == 1
