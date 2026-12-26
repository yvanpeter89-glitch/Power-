import random



def generate_match_world(seed=None):
    rng = random.Random(seed)
    year = rng.randint(1900, 2500)
    month = rng.randint(1, 12)
    day = rng.randint(1, 28)
    globe_seed = rng.randrange(10**9, 10**10)
    regions = ["Nord", "Sud", "Est", "Ouest", "Centre", "Archipel"]
    biomes = rng.sample(["Plaine", "Désert", "Toundra", "Jungle", "Volcan", "Océan"], 4)
    return {
        "date": {"day": day, "month": month, "year": year},
        "globe": {"seed": globe_seed, "regions": regions, "biomes": biomes},
    }


if __name__ == "__main__":
    print(generate_match_world())
