async function test() {
    try {
        const res = await fetch('http://localhost:3000/api/v1/posts?page=1&limit=10&status=PUBLISHED');
        const data = await res.json();
        console.log("Status:", res.status);
        console.log("Data:", JSON.stringify(data, null, 2));
    } catch (e) {
        console.error(e.message);
    }
}
test();
